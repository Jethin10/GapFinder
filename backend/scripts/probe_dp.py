
import sys
import os
import pkgutil

def probe_dp():
    print("🔍 Probing 'dp' package...")
    try:
        import dp
        print(f"✅ 'dp' imported: {dp}")
        if hasattr(dp, '__path__'):
             print(f"   Path: {dp.__path__}")
        
        # Try to find subpackages
        print("\nSubpackages in 'dp':")
        for importer, modname, ispkg in pkgutil.iter_modules(dp.__path__):
            print(f" - {modname} (is_pkg={ispkg})")
            
        # Try to import dp.agent
        try:
            import dp.agent
            print(f"\n✅ 'dp.agent' imported: {dp.agent}")
            if hasattr(dp.agent, '__path__'):
                print("\nSubpackages in 'dp.agent':")
                for importer, modname, ispkg in pkgutil.iter_modules(dp.agent.__path__):
                    print(f" - {modname} (is_pkg={ispkg})")
        except ImportError:
            print("❌ 'dp.agent' failed to import")

    except ImportError:
        print("❌ 'dp' failed to import")
        
    # Also blindly try to find tools
    print("\nBlindly checking for tools...")
    try:
        from dp.agent.tools import PaperSearchTool
        print("✅ Found dp.agent.tools.PaperSearchTool!")
    except:
        pass
        
    try:
        from dp.tools import PaperSearchTool
        print("✅ Found dp.tools.PaperSearchTool!")
    except:
        pass
        
    try:
        import bohr
        print(f"✅ 'bohr' imported: {bohr}")
    except:
        print("❌ 'bohr' failed to import")

if __name__ == "__main__":
    probe_dp()
