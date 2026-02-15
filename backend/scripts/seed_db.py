
import asyncio
import json
import logging
from datetime import datetime

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Import DB and Models 
# (Adjust paths assuming this script is run from backend root via `python -m scripts.seed_db` or similar)
import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

from app.models.database import init_db, async_session
from app.models.schemas import PaperModel

# Sample Data: "Machine Learning" & "AI" papers
SAMPLE_PAPERS = [
    {
        "id": "seed_001",
        "title": "Attention Is All You Need",
        "abstract": "The dominant sequence transduction models are based on complex recurrent or convolutional neural networks that include an encoder and a decoder. The best performing models also connect the encoder and decoder through an attention mechanism. We propose a new simple network architecture, the Transformer, based solely on attention mechanisms, dispensing with recurrence and convolutions entirely.",
        "authors": ["Vaswani, Ashish", "Shazeer, Noam", "Parmar, Niki", "Uszkoreit, Jakob", "Jones, Llion", "Gomez, Aidan N.", "Kaiser, Lukasz", "Polosukhin, Illia"],
        "year": 2017,
        "citation_count": 80000,
        "venue": "NeurIPS",
        "url": "https://arxiv.org/abs/1706.03762",
        "fields_of_study": ["Computer Science", "Artificial Intelligence"]
    },
    {
        "id": "seed_002",
        "title": "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding",
        "abstract": "We introduce a new language representation model called BERT, which stands for Bidirectional Encoder Representations from Transformers. Unlike recent language representation models, BERT is designed to pre-train deep bidirectional representations from unlabeled text by jointly conditioning on both left and right context in all layers.",
        "authors": ["Devlin, Jacob", "Chang, Ming-Wei", "Lee, Kenton", "Toutanova, Kristina"],
        "year": 2018,
        "citation_count": 60000,
        "venue": "NAACL-HLT",
        "url": "https://arxiv.org/abs/1810.04805",
        "fields_of_study": ["Computer Science", "Computation and Language"]
    },
    {
        "id": "seed_003",
        "title": "Deep Residual Learning for Image Recognition",
        "abstract": "Deeper neural networks are more difficult to train. We present a residual learning framework to ease the training of networks that are substantially deeper than those used previously. We explicitly reformulate the layers as learning residual functions with reference to the layer inputs, instead of learning unreferenced functions.",
        "authors": ["He, Kaiming", "Zhang, Xiangyu", "Ren, Shaoqing", "Sun, Jian"],
        "year": 2016,
        "citation_count": 150000,
        "venue": "CVPR",
        "url": "https://arxiv.org/abs/1512.03385",
        "fields_of_study": ["Computer Science", "Computer Vision"]
    },
    {
        "id": "seed_004",
        "title": "Generative Adversarial Nets",
        "abstract": "We propose a new framework for estimating generative models via an adversarial process, in which we simultaneously train two models: a generative model G that captures the data distribution, and a discriminative model D that estimates the probability that a sample came from the training data rather than G.",
        "authors": ["Goodfellow, Ian", "Pouget-Abadie, Jean", "Mirza, Mehdi", "Xu, Bing", "Warde-Farley, David", "Ozair, Sherjil", "Courville, Aaron", "Bengio, Yoshua"],
        "year": 2014,
        "citation_count": 50000,
        "venue": "NIPS",
        "url": "https://arxiv.org/abs/1406.2661",
        "fields_of_study": ["Computer Science", "Machine Learning"]
    },
     {
        "id": "seed_005",
        "title": "Language Models are Few-Shot Learners",
        "abstract": "Recent work has demonstrated substantial gains on many NLP tasks and benchmarks by pre-training on a large corpus of text followed by fine-tuning on a specific task. We demonstrate that scaling up language models greatly improves task-agnostic, few-shot performance, sometimes even reaching competitiveness with prior state-of-the-art fine-tuning approaches.",
        "authors": ["Brown, Tom B.", "Mann, Benjamin", "Ryder, Nick", "Subbiah, Melanie", "Kaplan, Jared", "Dhariwal, Prafulla", "Neelakantan, Arvind"],
        "year": 2020,
        "citation_count": 30000,
        "venue": "NeurIPS",
        "url": "https://arxiv.org/abs/2005.14165",
        "fields_of_study": ["Computer Science", "Computation and Language"]
    }
]

async def seed():
    logger.info("🌱 Seeding database with fallback papers...")
    
    # Ensure tables exist
    await init_db()
    
    async with async_session() as session:
        count = 0
        for p in SAMPLE_PAPERS:
            # Check if exists
            exists = await session.get(PaperModel, p["id"])
            if exists:
                logger.info(f"   Skipping {p['title']} (already exists)")
                continue
                
            paper = PaperModel(
                id=p["id"],
                query_id=-1, # -1 indicates seeded/fallback data
                title=p["title"],
                abstract=p["abstract"],
                authors=json.dumps(p["authors"]),
                year=p["year"],
                citation_count=p["citation_count"],
                venue=p["venue"],
                url=p["url"],
                fields_of_study=json.dumps(p["fields_of_study"]),
                references=json.dumps([])
            )
            session.add(paper)
            count += 1
            
        await session.commit()
        logger.info(f"✅ Seeded {count} new papers.")

if __name__ == "__main__":
    if os.name == 'nt':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(seed())
