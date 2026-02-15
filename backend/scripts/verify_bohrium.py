
import sys
import os

def check_bohrium():
    print("🔍 Verifying Bohrium SDK...")
    try:
        import bohr_agent_sdk
        print(f"✅ bohr-agent-sdk imported successfully! (Version: {getattr(bohr_agent_sdk, '__version__', 'unknown')})")
        
        from bohr_agent_sdk.tools.paper import PaperSearchTool
        print("✅ PaperSearchTool found.")
        
    except ImportError as e:
        print(f"❌ Import Failed: {e}")
        print("   Attempting to debug sys.path...")
        # print(sys.path)
    except Exception as e:
        print(f"❌ Unexpected Error: {e}")

if __name__ == "__main__":
    check_bohrium()
