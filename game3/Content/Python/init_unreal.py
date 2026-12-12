# Unreal Editor runs every Content/Python/init_unreal.py automatically at startup.
# We wait for the first editor tick so that the editor is fully loaded, then make sure
# the test world exists (world_setup.build does nothing if the level is already there).
import unreal

_handle = None


def _on_first_tick(_delta_seconds):
    global _handle
    unreal.unregister_slate_post_tick_callback(_handle)
    try:
        import world_setup
        world_setup.build(force=False)
    except Exception as exc:  # never break editor startup
        unreal.log_error("[world_setup] failed: {}".format(exc))


_handle = unreal.register_slate_post_tick_callback(_on_first_tick)
