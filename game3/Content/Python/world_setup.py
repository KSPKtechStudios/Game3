"""Builds the test level /Game/World/Maps/L_TestTerrain.

Runs automatically from init_unreal.py when the level does not exist yet.
To rebuild it by hand (e.g. after changes here), open Output Log, switch the
input from "Cmd" to "Python" and run:

    import importlib, world_setup; importlib.reload(world_setup); world_setup.build(force=True)
"""
import unreal

MAP_PATH = "/Game/World/Maps/L_TestTerrain"
MAT_DIR = "/Game/World/Materials"
TERRAIN_MAT = MAT_DIR + "/M_TerrainVertexColor"
WATER_MAT = MAT_DIR + "/M_WaterSimple"

LOG = "[world_setup] "


def _log(msg):
    unreal.log(LOG + msg)


def _set(obj, prop, value):
    """Set a property, but only warn if this engine version names it differently."""
    try:
        obj.set_editor_property(prop, value)
    except Exception as exc:
        unreal.log_warning(LOG + "could not set {}.{}: {}".format(obj.get_name(), prop, exc))


def _rot(pitch=0.0, yaw=0.0, roll=0.0):
    r = unreal.Rotator()
    r.pitch, r.yaw, r.roll = pitch, yaw, roll
    return r


# --------------------------------------------------------------------------- materials

def _make_material(path, build_fn):
    eal = unreal.EditorAssetLibrary
    if eal.does_asset_exist(path):
        return eal.load_asset(path)
    folder, name = path.rsplit("/", 1)
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    mat = tools.create_asset(name, folder, unreal.Material, unreal.MaterialFactoryNew())
    build_fn(mat)
    unreal.MaterialEditingLibrary.recompile_material(mat)
    eal.save_loaded_asset(mat)
    _log("created material " + path)
    return mat


def _const(mat, value, x, y):
    mel = unreal.MaterialEditingLibrary
    node = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, x, y)
    node.set_editor_property("r", value)
    return node


def _build_terrain_mat(mat):
    mel = unreal.MaterialEditingLibrary
    vc = mel.create_material_expression(mat, unreal.MaterialExpressionVertexColor, -400, 0)
    mel.connect_material_property(vc, "", unreal.MaterialProperty.MP_BASE_COLOR)
    mel.connect_material_property(_const(mat, 0.92, -400, 200), "", unreal.MaterialProperty.MP_ROUGHNESS)


def _build_water_mat(mat):
    mel = unreal.MaterialEditingLibrary
    col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -400, 0)
    col.set_editor_property("constant", unreal.LinearColor(0.01, 0.045, 0.06, 1.0))
    mel.connect_material_property(col, "", unreal.MaterialProperty.MP_BASE_COLOR)
    mel.connect_material_property(_const(mat, 0.04, -400, 200), "", unreal.MaterialProperty.MP_ROUGHNESS)
    mel.connect_material_property(_const(mat, 1.0, -400, 300), "", unreal.MaterialProperty.MP_SPECULAR)


# --------------------------------------------------------------------------- level

def _spawn(cls, label, location=None, rotation=None):
    eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    actor = eas.spawn_actor_from_class(cls, location or unreal.Vector(0, 0, 0), rotation or _rot())
    actor.set_actor_label(label)
    return actor


def _populate():
    terrain_mat = _make_material(TERRAIN_MAT, _build_terrain_mat)
    water_mat = _make_material(WATER_MAT, _build_water_mat)

    # Terrain (C++ class ATerrainGenerator)
    terrain = _spawn(unreal.TerrainGenerator, "Terrain")
    _set(terrain, "terrain_material", terrain_mat)
    terrain.regenerate()
    water_z = terrain.get_water_level()
    size_cm = terrain.get_editor_property("grid_size") * terrain.get_editor_property("cell_size")

    # Water: a big plane at water level
    water = _spawn(unreal.StaticMeshActor, "Water", unreal.Vector(0, 0, water_z))
    smc = water.static_mesh_component
    smc.set_static_mesh(unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Plane"))
    smc.set_material(0, water_mat)
    smc.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)
    smc.set_cast_shadow(False)
    scale = size_cm * 1.6 / 100.0
    water.set_actor_scale3d(unreal.Vector(scale, scale, 1))

    # Sun: low angle -> long shadows and visible light shafts through the fog
    sun = _spawn(unreal.DirectionalLight, "Sun", unreal.Vector(0, 0, 3000), _rot(pitch=-14, yaw=35))
    sl = sun.get_component_by_class(unreal.DirectionalLightComponent)
    sl.set_mobility(unreal.ComponentMobility.MOVABLE)
    _set(sl, "intensity", 8.0)
    warm = unreal.Color()
    warm.r, warm.g, warm.b, warm.a = 255, 226, 190, 255
    _set(sl, "light_color", warm)
    _set(sl, "atmosphere_sun_light", True)
    _set(sl, "enable_light_shaft_bloom", True)
    _set(sl, "bloom_scale", 0.25)
    _set(sl, "volumetric_scattering_intensity", 2.5)

    _spawn(unreal.SkyAtmosphere, "SkyAtmosphere")

    sky = _spawn(unreal.SkyLight, "SkyLight", unreal.Vector(0, 0, 2000))
    skc = sky.get_component_by_class(unreal.SkyLightComponent)
    skc.set_mobility(unreal.ComponentMobility.MOVABLE)
    _set(skc, "real_time_capture", True)

    _spawn(unreal.VolumetricCloud, "VolumetricCloud")

    # Volumetric height fog = mist in the valleys + light shafts
    fog = _spawn(unreal.ExponentialHeightFog, "Fog", unreal.Vector(0, 0, water_z))
    fc = fog.get_component_by_class(unreal.ExponentialHeightFogComponent)
    _set(fc, "fog_density", 0.035)
    _set(fc, "fog_height_falloff", 0.12)
    _set(fc, "enable_volumetric_fog", True)
    _set(fc, "volumetric_fog_scattering_distribution", 0.75)
    _set(fc, "volumetric_fog_extinction_scale", 1.5)

    ppv = _spawn(unreal.PostProcessVolume, "PostProcess")
    _set(ppv, "unbound", True)

    # Player start in the flat clearing at the centre
    spawn_z = terrain.get_terrain_height(0.0, 0.0) + 120.0
    _spawn(unreal.PlayerStart, "PlayerStart", unreal.Vector(0, 0, spawn_z))


def build(force=False):
    eal = unreal.EditorAssetLibrary
    les = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)

    if eal.does_asset_exist(MAP_PATH):
        if not force:
            return
        les.load_level(MAP_PATH)
        eas.destroy_actors(eas.get_all_level_actors())
        _log("rebuilding " + MAP_PATH)
    else:
        if not les.new_level(MAP_PATH):
            unreal.log_error(LOG + "could not create " + MAP_PATH)
            return
        _log("created " + MAP_PATH)

    _populate()
    les.save_current_level()
    _log("done – test level saved")
