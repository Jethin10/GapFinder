"""
LLM-powered research question generation using Claude or OpenAI.
"""

import json
from typing import Optional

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
        """
        Generate research questions for a gap.

        Args:
            gap: Gap dictionary with type, title, description, evidence
            related_papers: Top related papers for context
            num_questions: Number of questions to generate

        Returns:
            List of research question strings
        """
        prompt = self._build_prompt(gap, related_papers, num_questions)

        try:
            if self.provider == "anthropic":
                return await self._call_anthropic(prompt)
            elif self.provider == "openai":
                return await self._call_openai(prompt)
            elif self.provider == "gemini":
                return await self._call_gemini(prompt)
            else:
                logger.warning(f"Unknown LLM provider: {self.provider}, using templates")
                return self._template_questions(gap, num_questions)
        except Exception as e:
            logger.error(f"LLM call failed: {e}. Falling back to templates.")
            return self._template_questions(gap, num_questions)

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

    def _build_prompt(
        self, gap: dict, papers: list[dict] = None, n: int = 5
    ) -> str:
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
            if self.provider == "anthropic":
                # client = ... (reuse connection logic or refactor, for now just copy-paste safety)
                # Actually, let's reuse the internal _call methods if possible, but they expect list output.
                # I'll just use a direct call for now or simple refactor?
                # The _call_gemini etc return lists.
                # Let's add a _call_string method?
                # Or just hack it:
                return await self._call_string(prompt)
            elif self.provider == "openai":
                return await self._call_string(prompt)
            elif self.provider == "gemini":
                return await self._call_string(prompt)
            else:
                return " + ".join(keywords[:3]).title()
        except Exception:
            return " + ".join(keywords[:3]).title()

    async def _call_string(self, prompt: str) -> str:
        """Generic string response from LLM."""
        try:
            if self.provider == "gemini":
                import google.generativeai as genai
                genai.configure(api_key=settings.gemini_api_key)
                model = genai.GenerativeModel(self.model)
                response = await model.generate_content_async(prompt)
                return response.text.strip().replace('"', '').replace('\n', '')
            
            # ... implement others if needed, for now Gemini is the focus
            return ""
        except Exception as e:
            logger.error(f"LLM String Gen failed: {e}")
            raise e

    async def _call_gemini(self, prompt: str) -> list[str]:
        """Call Gemini API via Google Generative AI SDK."""
        import google.generativeai as genai

        genai.configure(api_key=settings.gemini_api_key)
        model = genai.GenerativeModel(self.model)

        # Gemini async support is available but sync call in executor is safer for now if needed,
        # but generate_content_async is the way.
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
            # Try JSON parsing first
            # Find the JSON array in the response
            start = text.find("[")
            end = text.rfind("]") + 1
            if start >= 0 and end > start:
                questions = json.loads(text[start:end])
                if isinstance(questions, list):
                    return [q.strip() for q in questions if isinstance(q, str)]
        except (json.JSONDecodeError, ValueError):
            pass

        # Fallback: split by newlines and filter
        lines = text.strip().split("\n")
        questions = []
        for line in lines:
            line = line.strip().lstrip("0123456789.-) ")
            if line and "?" in line and len(line) > 20:
                questions.append(line)

        return questions[:5]

    def _template_questions(self, gap: dict, n: int = 5) -> list[str]:
        """
        Generate template-based questions as a fallback.
        Used when LLM API is unavailable.
        """
        title = gap.get("title", "this area")
        gap_type = gap.get("gap_type", "research")
        keywords = gap.get("keywords", [])

        templates = {
            "implementation": [
                f"What are the main barriers preventing production-ready implementations of {title}?",
                f"How can existing {title} research be translated into efficient, scalable software libraries?",
                f"What benchmarking framework is needed to evaluate implementations of {title}?",
                f"Can {title} be implemented efficiently on commodity hardware for practical use?",
                f"What software design patterns are most suitable for {title} libraries?",
            ],
            "research": [
                f"What are the theoretical foundations needed to advance {title}?",
                f"How does {title} compare to related approaches in terms of scalability and accuracy?",
                f"What novel architectures could address the current limitations of {title}?",
                f"Can transfer learning techniques accelerate progress in {title}?",
                f"What datasets and benchmarks are needed to properly evaluate advances in {title}?",
            ],
            "cross_domain": [
                f"Can methods from one component of {title} be transferred to improve the other?",
                f"What emerge when combining approaches from both areas of {title}?",
                f"How can insights from {title} lead to novel hybrid methodologies?",
                f"What are the challenges in bridging the two domains of {title}?",
                f"Can {title} create new application areas not addressed by either field alone?",
            ],
        }

        return templates.get(gap_type, templates["research"])[:n]
