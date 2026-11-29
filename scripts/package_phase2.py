import os
import sys
import zipfile
import re

OUTPUT_ZIP = "LabTrace_Phase2_Review.zip"

INCLUDE_PATHS = [
    "src",
    "public",
    "docs",
    "reference/approved-frontend",
    "phase1-firebase-harness",
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "vite.config.ts",
    "vitest.config.ts",
    "index.html",
    ".gitignore",
    "README.md",
]

EXCLUDE_DIRS = {
    "node_modules",
    "dist",
    ".git",
    ".vscode",
    ".idea",
    ".system_generated",
    "__pycache__",
}

EXCLUDE_FILES = {
    ".env",
    ".env.local",
    ".env.development.local",
    ".env.test.local",
    ".env.production.local",
    "LabTrace_Frontend_Source.zip",
    "LabTrace_Phase1C_Review.zip",
    OUTPUT_ZIP,
}

SECRET_PATTERNS = [
    re.compile(r'AIzaSy[A-Za-z0-9_-]{33}'),
    re.compile(r'6LdNtTgu[A-Za-z0-9_-]{32}'),
]

def is_excluded(path: str) -> bool:
    norm = os.path.normpath(path)
    parts = norm.split(os.sep)
    for p in parts:
        if p in EXCLUDE_DIRS:
            return True
        if p.startswith(".env") and not p.endswith(".example"):
            return True
    base = os.path.basename(norm)
    if base in EXCLUDE_FILES:
        return True
    return False

def package_zip():
    print(f"Creating {OUTPUT_ZIP}...")
    file_count = 0
    with zipfile.ZipFile(OUTPUT_ZIP, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for item in INCLUDE_PATHS:
            if not os.path.exists(item):
                print(f"Warning: {item} does not exist, skipping.")
                continue
            if os.path.isfile(item):
                if not is_excluded(item):
                    zf.write(item, item)
                    file_count += 1
            else:
                for root, dirs, files in os.walk(item):
                    dirs[:] = [d for d in dirs if not is_excluded(os.path.join(root, d))]
                    for f in files:
                        fp = os.path.join(root, f)
                        if not is_excluded(fp):
                            rel_path = os.path.relpath(fp, ".")
                            zf.write(fp, rel_path)
                            file_count += 1

    zip_size = os.path.getsize(OUTPUT_ZIP)
    print(f"Successfully packaged {file_count} files into {OUTPUT_ZIP} ({zip_size / 1024:.2f} KB)")

    # Run secret scan on the created ZIP archive
    print("Running security byte scan on ZIP archive...")
    secret_findings = []
    with zipfile.ZipFile(OUTPUT_ZIP, 'r') as zf:
        for name in zf.namelist():
            # Exclude docs/baseline-audit.md or other known docs if they discuss format, but check for real keys
            data = zf.read(name)
            try:
                text = data.decode('utf-8', errors='ignore')
                for pat in SECRET_PATTERNS:
                    matches = pat.findall(text)
                    if matches:
                        secret_findings.append((name, matches))
            except Exception:
                pass

    if secret_findings:
        print("CRITICAL SECURITY ERROR: Disallowed secrets detected in archive:")
        for name, matches in secret_findings:
            print(f"  {name}: {matches}")
        sys.exit(1)
    else:
        print("SECURITY SCAN CLEAN: 0 secret leaks detected across all packaged archive bytes.")

if __name__ == "__main__":
    package_zip()
