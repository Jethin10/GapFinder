
import os
import site

def list_roots():
    print("🔍 Scanning site-packages...")
    roots = site.getsitepackages()
    for root in roots:
        if not os.path.exists(root):
            continue
        print(f"Checking {root}")
        try:
            items = os.listdir(root)
            for item in items:
                if item.lower().startswith("bohr") or item.lower().startswith("dp"):
                    full_path = os.path.join(root, item)
                    is_dir = os.path.isdir(full_path)
                    print(f" Found: {item} (Dir: {is_dir})")
                    if is_dir and item == "dp":
                         # List subdirs of dp
                         try:
                             sub = os.listdir(full_path)
                             print(f"   Contents of dp: {sub}")
                             if "agent" in sub:
                                 sub2 = os.listdir(os.path.join(full_path, "agent"))
                                 print(f"     Contents of dp/agent: {sub2}")
                         except:
                             pass
        except Exception as e:
            print(f"Error reading {root}: {e}")

if __name__ == "__main__":
    list_roots()
