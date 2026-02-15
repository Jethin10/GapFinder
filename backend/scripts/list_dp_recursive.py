
import os
import dp

def list_all_dp_files():
    base_dir = os.path.dirname(dp.__file__)
    print(f"Listing all files in {base_dir}")
    with open("dp_files.txt", "w", encoding="utf-8") as f:
        for root, dirs, files in os.walk(base_dir):
            for file in files:
                if file.endswith(".py"):
                    rel_path = os.path.relpath(os.path.join(root, file), base_dir)
                    f.write(f"{rel_path}\n")

if __name__ == "__main__":
    list_all_dp_files()
