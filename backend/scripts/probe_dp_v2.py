
import sys
import os
import pkgutil
import importlib

def probe_dp_improved():
    print("🔍 Extended Probe...")
    
    try:
        import dp
        print(f"✅ Imported dp from {dp.__file__}")
    except ImportError:
        print("❌ Failed to import dp")
        return

    try:
        import dp.agent
        print(f"✅ Imported dp.agent from {dp.agent.__file__}")
    except ImportError:
        print("❌ Failed to import dp.agent")
        return

    # Try to verify tools path
    candidates = [
        "dp.agent.tools",
        "dp.agent.tools.paper",
        "dp.agent.tool.paper",
        "dp.tools.paper",
    ]
    
    for c in candidates:
        try:
            m = importlib.import_module(c)
            print(f"✅ Imported {c}")
            if hasattr(m, "PaperSearchTool"):
                print(f"   🎉 Found PaperSearchTool in {c}!")
        except ImportError:
            print(f"   (No module {c})")
        except Exception as e:
            print(f"   (Error importing {c}: {e})")

if __name__ == "__main__":
    probe_dp_improved()
