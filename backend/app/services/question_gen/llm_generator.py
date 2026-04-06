"""
LLM-powered research question generation using Claude, OpenAI, or Gemini.
"""

import json

from loguru import logger

from app.config import settings


class QuestionGenerator:
    """Generate specific, pursuable research questions for identified gaps."""

    def __init__(self):
        self.provider = settings.llm_provider
        self.model = settings.llm_model

    async def generate_questions(
        self,
        gap: dict,
        related_papers: list[dict] = None,
        num_questions: int = 5,
    ) -> list[str]:
        """Generate research questions for a gap."""
        prompt = self._build_prompt(gap, related_papers, num_questions)

        try:
            if self.provider == "anthropic":
                questions = await self._call_anthropic(prompt)
                return self._finalize_questions(questions, gap, related_papers, num_questions)
            if self.provider == "openai":
                questions = await self._call_openai(prompt)
                return self._finalize_questions(questions, gap, related_papers, num_questions)
            if self.provider == "gemini":
                questions = await self._call_gemini(prompt)
                return self._finalize_questions(questions, gap, related_papers, num_questions)

            logger.warning(f"Unknown LLM provider: {self.provider}, using templates")
            return self._template_questions(gap, related_papers, num_questions)
        except Exception as e:
            logger.error(f"LLM call failed: {e}. Falling back to templates.")
            return self._template_questions(gap, related_papers, num_questions)

    async def generate_gap_insight(self, gap: dict, papers: list[dict]) -> str:
        """Generate a strategic insight explaining what is lacking and why it matters."""
        titles = [p.get("title", "") for p in papers[:5]]

        prompt = f"""You are a senior research strategist. Analyze this research gap.

Topic: {gap.get('title', 'Unknown')}
Type: {gap.get('gap_type', 'Research Gap')}
Context: {gap.get('description', '')}
Trend: {gap.get('trend', 'unknown')} (Growth: {gap.get('growth_rate', 0):.0f}%)
Key Papers:
{chr(10).join(f"- {t}" for t in titles)}

Write a concise, high-level "Strategic Insight" (2-3 sentences).
Explain EXACTLY what technical components, AI architectures, or methodologies are LACKING.
Explain WHY this is a high-value opportunity.
Do not use "The gap is...". Start directly with the insight.
Example: "Current methods rely heavily on CNNs, lacking integration with graph-based logic for molecular topology. Bridging this would allow for..."
Response:"""

        return await self._call_string(prompt)

    def _build_prompt(self, gap: dict, papers: list[dict] = None, n: int = 5) -> str:
        """Build the prompt for question generation."""
        papers_context = ""
        if papers:
            paper_list = "\n".join(
                f"- \"{p.get('title', 'N/A')}\" ({p.get('year', 'N/A')}, "
                f"{p.get('citation_count', 0)} citations)"
                for p in papers[:7]
            )
            papers_context = f"\n\nRelated papers in this area:\n{paper_list}"

        evidence_str = ""
        if gap.get("evidence"):
            evidence_str = f"\n\nEvidence:\n{json.dumps(gap['evidence'], indent=2)}"

        return f"""You are a research advisor identifying the next big breakthrough.

Gap: {gap.get('title', 'Unknown')} ({gap.get('gap_type', 'research')})
Current State: {gap.get('description', 'N/A')}
{evidence_str}
{papers_context}

Generate {n} specific, high-impact research questions that would define the next steps for this field.
Focus on "What is missing?" and "Which AIs/Architectures are lacking?".

Requirements:
1.  **Specific Architectures**: Mention specific missing technologies (e.g., "Transformers", "GNNs", "RL", "Neuro-symbolic").
2.  **Actionable**: Questions should sound like paper titles or thesis topics.
3.  **Neatly Formatted**: Clear, professional academic tone.

Return ONLY the questions as a JSON array of strings.
Example: ["How can GNNs be improved with attention mechanisms for...", "Why has Reinforcement Learning failed to..."]"""

    async def generate_topic_label(self, keywords: list[str], papers: list[dict]) -> str:
        """Generate a concise, professional research topic label."""
        if not keywords and not papers:
            return "General Research"

        titles = [p.get("title", "") for p in papers[:5]]
        prompt = f"""You are a research classifier.

Keywords: {", ".join(keywords[:10])}
Papers:
{chr(10).join(f"- {t}" for t in titles)}

Generate a SINGLE, concise, professional research topic label (3-7 words) for this cluster.
Avoid generic terms like "Analysis of" or "Study of".
Format: Title Case.
Example: "Graph Neural Networks for Drug Discovery"
Response:"""

        try:
            if self.provider in {"anthropic", "openai", "gemini"}:
                label = await self._call_string(prompt)
                cleaned = self._clean_label(label)
                if cleaned:
                    return cleaned
        except Exception:
            logger.exception("Topic label generation failed; using fallback label")

        return self._fallback_topic_label(keywords, papers)

    async def _call_string(self, prompt: str) -> str:
        """Generic string response from LLM."""
        try:
            if self.provider == "gemini":
                import google.generativeai as genai

                genai.configure(api_key=settings.gemini_api_key)
                model = genai.GenerativeModel(self.model)
                response = await model.generate_content_async(prompt)
                return response.text.strip().replace('"', "").replace("\n", " ")

            return ""
        except Exception as e:
            logger.error(f"LLM String Gen failed: {e}")
            raise e

    async def _call_gemini(self, prompt: str) -> list[str]:
        """Call Gemini API via Google Generative AI SDK."""
        import google.generativeai as genai

        genai.configure(api_key=settings.gemini_api_key)
        model = genai.GenerativeModel(self.model)
        response = await model.generate_content_async(prompt)
        return self._parse_questions(response.text)

    async def _call_anthropic(self, prompt: str) -> list[str]:
        """Call Claude API."""
        import anthropic

        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        message = await client.messages.create(
            model=self.model,
            max_tokens=1024,
            messages=[{"role": "user", "content": prompt}],
        )

        response_text = message.content[0].text
        return self._parse_questions(response_text)

    async def _call_openai(self, prompt: str) -> list[str]:
        """Call OpenAI API."""
        from openai import AsyncOpenAI

        client = AsyncOpenAI(api_key=settings.openai_api_key)
        response = await client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1024,
            temperature=0.7,
        )

        response_text = response.choices[0].message.content
        return self._parse_questions(response_text)

    def _parse_questions(self, text: str) -> list[str]:
        """Parse LLM response into a list of questions."""
        try:
            start = text.find("[")
            end = text.rfind("]") + 1
            if start >= 0 and end > start:
                questions = json.loads(text[start:end])
                if isinstance(questions, list):
                    return [q.strip() for q in questions if isinstance(q, str)]
        except (json.JSONDecodeError, ValueError):
            pass

        lines = text.strip().split("\n")
        questions = []
        for line in lines:
            line = line.strip().lstrip("0123456789.-) ")
            if line and "?" in line and len(line) > 20:
                questions.append(line)

        return questions[:5]

    def _finalize_questions(
        self,
        questions: list[str],
        gap: dict,
        related_papers: list[dict] | None,
        n: int,
    ) -> list[str]:
        cleaned = []
        seen = set()

        for question in questions:
            normalized = " ".join((question or "").split())
            if len(normalized) < 20:
                continue
            key = normalized.lower()
            if key in seen:
                continue
            seen.add(key)
            cleaned.append(normalized)

        if len(cleaned) >= max(3, min(n, 5)):
            return cleaned[:n]

        fallback = self._template_questions(gap, related_papers, n)
        for question in fallback:
            key = question.lower()
            if key not in seen:
                cleaned.append(question)
                seen.add(key)
            if len(cleaned) >= n:
                break

        return cleaned[:n]

    def _clean_label(self, label: str) -> str:
        cleaned = (label or "").strip().strip('"').strip("'")
        cleaned = " ".join(cleaned.split())
        return cleaned[:120]

    def _fallback_topic_label(self, keywords: list[str], papers: list[dict]) -> str:
        """Create a readable fallback title when the LLM is unavailable."""
        normalized_keywords = []
        for keyword in keywords:
            normalized = self._normalize_keyword(keyword)
            if normalized:
                normalized_keywords.append(normalized)

        normalized_keywords = normalized_keywords[:4]

        if len(normalized_keywords) >= 3:
            first, second, third = normalized_keywords[:3]
            return f"{first} for {second.lower()} and {third.lower()}"
        if len(normalized_keywords) == 2:
            first, second = normalized_keywords
            return f"{first} for {second.lower()}"
        if len(normalized_keywords) == 1:
            return normalized_keywords[0]

        for paper in papers:
            title = (paper.get("title") or "").strip()
            if title:
                return title[:120]

        return "General Research Direction"

    def _normalize_keyword(self, keyword: str) -> str:
        cleaned = " ".join(str(keyword).replace("+", " ").replace("_", " ").split()).strip()
        if not cleaned:
            return ""

        words = []
        for word in cleaned.split():
            if word.isupper() and len(word) <= 5:
                words.append(word)
            else:
                words.append(word.capitalize())
        return " ".join(words)

    def _template_questions(
        self,
        gap: dict,
        related_papers: list[dict] | None = None,
        n: int = 5,
    ) -> list[str]:
        """Generate gap-specific fallback questions when the LLM is unavailable."""
        title = gap.get("title", "this area")
        gap_type = gap.get("gap_type", "research")
        evidence = gap.get("evidence", {}) or {}
        keywords = [
            self._normalize_keyword(keyword)
            for keyword in gap.get("keywords", [])
            if self._normalize_keyword(keyword)
        ]
        focus_a = keywords[0] if len(keywords) > 0 else title
        focus_b = keywords[1] if len(keywords) > 1 else "real-world deployment"
        focus_c = keywords[2] if len(keywords) > 2 else "robust evaluation"
        top_paper = ""
        if related_papers:
            top_paper = (related_papers[0].get("title") or "").strip()

        if gap_type == "implementation":
            templates = [
                f"How can {focus_a} be turned into a production-ready system for {focus_b.lower()} workloads?",
                f"What engineering architecture is needed to make {title} reliable, scalable, and reproducible in practice?",
                f"Which benchmarks and deployment constraints best expose the gap between current {focus_a.lower()} papers and usable implementations?",
                f"How can {focus_b.lower()} pipelines be redesigned to integrate {focus_a.lower()} without unacceptable latency or cost?",
                f"What open-source framework design would make {title} easier to evaluate, extend, and adopt?",
            ]
        elif gap_type == "cross_domain":
            other_topic = evidence.get("topic_2") or focus_b
            first_topic = evidence.get("topic_1") or focus_a
            templates = [
                f"How can methods from {first_topic} be adapted to improve {other_topic.lower()} without losing domain-specific performance?",
                f"What shared representation would allow {first_topic.lower()} and {other_topic.lower()} to work together in a single model?",
                f"Which benchmark task would best demonstrate the value of combining {first_topic.lower()} with {other_topic.lower()}?",
                f"What failure modes appear when {first_topic.lower()} techniques are transferred into {other_topic.lower()} settings?",
                f"How can hybrid architectures combine {first_topic.lower()} and {other_topic.lower()} more effectively than separate pipelines?",
            ]
        else:
            growth_note = evidence.get("growth_rate")
            growth_phrase = (
                f" under fast growth conditions ({int(growth_note)}% growth)"
                if isinstance(growth_note, (int, float))
                else ""
            )
            paper_reference = f" compared with prior work such as {top_paper}" if top_paper else ""
            templates = [
                f"What model architecture could advance {title}{growth_phrase} better than current approaches{paper_reference}?",
                f"How can {focus_a.lower()} be combined with {focus_b.lower()} to address the current limits of {title}?",
                f"What dataset or benchmark is missing for evaluating progress in {title} under realistic {focus_c.lower()} conditions?",
                f"Which theoretical assumptions currently block progress in {title}, and how can they be tested empirically?",
                f"How can training or transfer strategies be redesigned so that {title} performs better in {focus_b.lower()} settings?",
            ]

        deduped = []
        seen = set()
        for question in templates:
            normalized = " ".join(question.split())
            if normalized.lower() in seen:
                continue
            deduped.append(normalized)
            seen.add(normalized.lower())
        return deduped[:n]
