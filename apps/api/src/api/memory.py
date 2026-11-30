import atexit

from psycopg_pool import ConnectionPool
from langgraph.checkpoint.postgres import PostgresSaver
from api.config import DATABASE_URL


pool = ConnectionPool(
    
    conninfo=DATABASE_URL,
    max_size=5,
    kwargs={"autocommit": True, "prepare_threshold": 0},
    open=True,
    # Supabase closes connections that sit idle. Before handing out a connection,
    # test it and replace it if it's dead (same idea as pool_pre_ping in database.py).
    check=ConnectionPool.check_connection,
    # Also retire connections idle for 5 minutes, before Supabase drops them.
    max_idle=300,
)
# Close the pool cleanly when the program exits, so its background threads stop
# and the database connections are released (otherwise psycopg warns at exit).
atexit.register(pool.close)


checkpointer = PostgresSaver(pool)
# Creates the checkpoint tables if they don't exist yet (fresh database).
checkpointer.setup()

# Supabase exposes every public table through its REST API, so these tables need
# Row Level Security like all the others (see the RLS migration). We do it here,
# right after setup(), because on a fresh database these tables only exist from
# this point on. Safe to run on every startup: enabling RLS twice changes nothing.
CHECKPOINT_TABLES = ["checkpoints", "checkpoint_blobs", "checkpoint_writes", "checkpoint_migrations"]
with pool.connection() as conn:
    for table in CHECKPOINT_TABLES:
        conn.execute(f"ALTER TABLE public.{table} ENABLE ROW LEVEL SECURITY")