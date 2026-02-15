
import sys
import os
import pkgutil

def main():
    with open("probe_output.txt", "w", encoding="utf-8") as f:
        f.write("--- Probe Start ---\n")
        try:
            import dp
            f.write(f"Imported dp from {dp.__file__}\n")
            f.write(f"dp path: {dp.__path__}\n")
            f.write("Subpackages in dp:\n")
            for importer, modname, ispkg in pkgutil.iter_modules(dp.__path__):
                f.write(f" - {modname} (pkg={ispkg})\n")
            
            import dp.agent
            f.write(f"\nImported dp.agent from {dp.agent.__file__}\n")
            f.write(f"dp.agent path: {dp.agent.__path__}\n")
            f.write("Subpackages in dp.agent:\n")
            for importer, modname, ispkg in pkgutil.iter_modules(dp.agent.__path__):
                f.write(f" - {modname} (pkg={ispkg})\n")
                
        except ImportError as e:
            f.write(f"ImportError: {e}\n")
        except Exception as e:
            f.write(f"Error: {e}\n")
            
if __name__ == "__main__":
    main()
