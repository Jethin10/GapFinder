
import importlib
import pkgutil

def find_paper_tool():
    print("SEARCHING FOR PAPER TOOL...")
    
    # Try 1: dp.agent.tools
    try:
        import dp.agent.tools
        print("✅ Imported dp.agent.tools")
        if hasattr(dp.agent.tools, "PaperSearchTool"):
            print("🎉 Found PaperSearchTool in dp.agent.tools")
        else:
            print("❌ PaperSearchTool NOT in dp.agent.tools")
            print(f"   Contents: {dir(dp.agent.tools)}")
    except ImportError:
        print("❌ Could not import dp.agent.tools")

    # Try 2: Look for 'paper' module in dp.agent
    try:
        import dp.agent
        if hasattr(dp.agent, "__path__"):
             for importer, modname, ispkg in pkgutil.walk_packages(dp.agent.__path__, prefix="dp.agent."):
                 if "paper" in modname or "tool" in modname:
                     print(f"   Found candidate module: {modname}")
                     try:
                         m = importlib.import_module(modname)
                         if hasattr(m, "PaperSearchTool"):
                             print(f"🎉 FOUND IT in {modname}!")
                     except:
                         pass
    except:
        pass

if __name__ == "__main__":
    find_paper_tool()
