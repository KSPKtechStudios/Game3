// Procedural low-poly terrain for testing the world look.
// Generates a flat-shaded heightfield mesh with vertex colors (water edge, grass, forest, rock, snow).

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "TerrainGenerator.generated.h"

class UProceduralMeshComponent;
class UMaterialInterface;

UCLASS()
class GAME3_API ATerrainGenerator : public AActor
{
	GENERATED_BODY()

public:
	ATerrainGenerator();

	/** Rebuilds the terrain mesh from the current settings. */
	UFUNCTION(BlueprintCallable, CallInEditor, Category = "Terrain")
	void Regenerate();

	/** Terrain surface height (world Z) at a world XY location. */
	UFUNCTION(BlueprintCallable, Category = "Terrain")
	float GetTerrainHeight(float WorldX, float WorldY) const;

	/** World Z of the water surface. */
	UFUNCTION(BlueprintCallable, Category = "Terrain")
	float GetWaterLevel() const { return GetActorLocation().Z + WaterLevel; }

	/** Random seed: change to get a different landscape. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain")
	int32 Seed = 1337;

	/** Number of quads per side. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain", meta = (ClampMin = "8", ClampMax = "512"))
	int32 GridSize = 160;

	/** Size of one quad in cm. Large quads = chunky low-poly look. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain", meta = (ClampMin = "25"))
	float CellSize = 250.f;

	/** Maximum hill height in cm. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain")
	float HeightScale = 4500.f;

	/** Base noise frequency (smaller = wider hills). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain")
	float NoiseFrequency = 0.00006f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain", meta = (ClampMin = "1", ClampMax = "8"))
	int32 Octaves = 5;

	/** Water surface height relative to the actor, in cm. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain")
	float WaterLevel = 300.f;

	/** Radius (cm) of the flattened clearing at the centre, where the player spawns. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain")
	float SpawnClearingRadius = 2500.f;

	/** Height (cm) of the spawn clearing relative to the actor. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain")
	float SpawnClearingHeight = 900.f;

	/** Material that should display vertex colors (M_TerrainVertexColor). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Terrain")
	TObjectPtr<UMaterialInterface> TerrainMaterial;

	virtual void OnConstruction(const FTransform& Transform) override;

protected:
	UPROPERTY(VisibleAnywhere, Category = "Terrain")
	TObjectPtr<UProceduralMeshComponent> Mesh;

private:
	/** Height relative to the actor at local XY. */
	float SampleHeight(float LocalX, float LocalY) const;
	FColor PickColor(float AvgHeight, float SlopeZ, int32 FaceIndex) const;
};
