import os
import sqlite3

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'users.db')
conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

# Show all tables
cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
tables = cursor.fetchall()
print("=== TABLES IN users.db ===")
for t in tables:
    print(" -", t[0])

# Show schema
print()
cursor.execute("PRAGMA table_info(users)")
cols = cursor.fetchall()
print("=== SCHEMA: users table ===")
print(f"  {'CID':<5} {'Column':<20} {'Type':<15} {'NotNull':<10} {'Default'}")
print("  " + "-"*65)
for c in cols:
    print(f"  {c[0]:<5} {c[1]:<20} {c[2]:<15} {c[3]:<10} {c[4]}")

# Show all rows (hide password hash for security)
cursor.execute("SELECT id, username, email, created_at FROM users")
rows = cursor.fetchall()
print()
print("=== DATA: users table ===")
print(f"  {'ID':<5} {'Username':<20} {'Email':<35} {'Created At'}")
print("  " + "-"*80)
for r in rows:
    print(f"  {str(r[0]):<5} {r[1]:<20} {r[2]:<35} {r[3]}")

print(f"\n  Total records: {len(rows)}")
conn.close()
