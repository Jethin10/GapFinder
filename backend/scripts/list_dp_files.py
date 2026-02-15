
import os
import sys

def list_files():
    try:
        import dp
        base_dir = os.path.dirname(dp.__file__)
        print(f"Base Dir: {base_dir}")
        for root, dirs, files in os.walk(base_dir):
            for file in files:
                if file.endswith(".py"):
                    rel_path = os.path.relpath(os.path.join(root, file), base_dir)
                    print(f" - {rel_path}")
    except ImportError:
        print("Could not import dp")

if __name__ == "__main__":
    list_files()
