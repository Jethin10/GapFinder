import asyncio
import sys
import os
from loguru import logger

# Add backend to path to import config
sys.path.append(os.getcwd())

from app.config import settings

async def verify_github():
    if not settings.github_token:
        logger.warning("⚠️ GitHub Token is not set.")
        return False
    
    import httpx
    headers = {"Authorization": f"token {settings.github_token}", "Accept": "application/vnd.github.v3+json"}
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get("https://api.github.com/user", headers=headers)
            if response.status_code == 200:
                logger.success("✅ GitHub Token is valid!")
                return True
            else:
                logger.error(f"❌ GitHub Token invalid: {response.status_code} {response.text}")
                return False
        except Exception as e:
            logger.error(f"❌ Error verifying GitHub: {e}")
            return False

async def verify_semantic_scholar():
    if not settings.semantic_scholar_api_key:
        logger.info("ℹ️ Semantic Scholar API key is missing (optional, proceeding with free tier).")
        return True
    
    import httpx
    headers = {"x-api-key": settings.semantic_scholar_api_key}
    async with httpx.AsyncClient() as client:
        try:
            # Test with a simple search
            response = await client.get(
                "https://api.semanticscholar.org/graph/v1/paper/search?query=test&limit=1",
                headers=headers
            )
            if response.status_code == 200:
                logger.success("✅ Semantic Scholar API key is valid!")
                return True
            else:
                logger.error(f"❌ Semantic Scholar key invalid: {response.status_code}")
                return False
        except Exception as e:
            logger.error(f"❌ Error verifying Semantic Scholar: {e}")
            return False

async def verify_llm():
    provider = settings.llm_provider
    if provider == "anthropic":
        if not settings.anthropic_api_key:
            logger.error("❌ Anthropic API Key is not set.")
            return False
        import anthropic
        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        try:
            await client.messages.create(
                model=settings.llm_model,
                max_tokens=10,
                messages=[{"role": "user", "content": "Hello"}]
            )
            logger.success("✅ Anthropic connectivity verified!")
            return True
        except Exception as e:
            logger.error(f"❌ Anthropic verification failed: {e}")
            return False
    elif provider == "openai":
        if not settings.openai_api_key:
            logger.error("❌ OpenAI API Key is not set.")
            return False
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=settings.openai_api_key)
        try:
            await client.chat.completions.create(
                model=settings.llm_model,
                messages=[{"role": "user", "content": "Hello"}],
                max_tokens=10
            )
            logger.success("✅ OpenAI connectivity verified!")
            return True
        except Exception as e:
            logger.error(f"❌ OpenAI verification failed: {e}")
            return False
    else:
        logger.warning(f"⚠️ Unknown LLM provider: {provider}")
        return False

async def main():
    logger.info("Starting API connectivity verification...")
    
    github_ok = await verify_github()
    ss_ok = await verify_semantic_scholar()
    llm_ok = await verify_llm()
    
    if github_ok and ss_ok and llm_ok:
        logger.success("🎉 All critical APIs are connected correctly!")
    else:
        logger.warning("⚠️ Some APIs failed verification. Check logs above.")

if __name__ == "__main__":
    # Add backend to sys.path if not already there
    backend_path = os.path.join(os.getcwd(), "backend")
    if os.path.exists(backend_path) and backend_path not in sys.path:
        sys.path.append(backend_path)
    
    # Also add current directory if it's backend
    if os.path.basename(os.getcwd()) == "backend" and os.getcwd() not in sys.path:
        sys.path.append(os.getcwd())

    # Try to find .env in current or backend dir
    env_paths = [".env", "backend/.env", "../.env"]
    env_found = False
    for p in env_paths:
        if os.path.exists(p):
            env_found = True
            break
    
    if not env_found:
        logger.error("❌ .env file not found.")
        sys.exit(1)
        
    asyncio.run(main())
