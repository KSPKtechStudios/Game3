#include "World/TerrainGenerator.h"

#include "ProceduralMeshComponent.h"
#include "Materials/MaterialInterface.h"

ATerrainGenerator::ATerrainGenerator()
{
	PrimaryActorTick.bCanEverTick = false;

	Mesh = CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("TerrainMesh"));
	Mesh->bUseAsyncCooking = true;
	Mesh->SetCollisionProfileName(UCollisionProfile::BlockAll_ProfileName);
	Mesh->SetCastShadow(true);
	RootComponent = Mesh;
}

void ATerrainGenerator::OnConstruction(const FTransform& Transform)
{
	Super::OnConstruction(Transform);
	Regenerate();
}

float ATerrainGenerator::SampleHeight(float LocalX, float LocalY) const
{
	// Seed offsets the noise domain.
	const float OffX = (Seed % 1000) * 137.13f;
	const float OffY = (Seed / 1000 % 1000) * 71.71f + (Seed % 97) * 13.3f;

	float Amplitude = 1.f;
	float Frequency = NoiseFrequency;
	float Sum = 0.f;
	float Norm = 0.f;
	for (int32 i = 0; i < Octaves; ++i)
	{
		const FVector2D P((LocalX * Frequency) + OffX + i * 19.7f, (LocalY * Frequency) + OffY - i * 31.3f);
		Sum += FMath::PerlinNoise2D(P) * Amplitude;
		Norm += Amplitude;
		Amplitude *= 0.5f;
		Frequency *= 2.f;
	}
	float N = Sum / Norm;                 // roughly -1..1 (usually -0.6..0.6)
	N = FMath::Clamp(N * 1.6f, -1.f, 1.f);

	// Remap so lowlands are gentle and peaks are sharper.
	const float T = (N + 1.f) * 0.5f;     // 0..1
	float Height = FMath::Pow(T, 1.8f) * HeightScale;

	// Slight downward slope towards the edges so the map ends in water.
	const float Half = GridSize * CellSize * 0.5f;
	const float EdgeDist = FMath::Max(FMath::Abs(LocalX), FMath::Abs(LocalY)) / FMath::Max(Half, 1.f);
	const float EdgeFade = FMath::SmoothStep(0.75f, 1.f, EdgeDist);
	Height = FMath::Lerp(Height, -800.f, EdgeFade);

	// Flatten a clearing at the centre for the player spawn.
	const float Dist = FMath::Sqrt(LocalX * LocalX + LocalY * LocalY);
	const float Blend = FMath::SmoothStep(SpawnClearingRadius, SpawnClearingRadius * 2.f, Dist);
	return FMath::Lerp(SpawnClearingHeight, Height, Blend);
}

float ATerrainGenerator::GetTerrainHeight(float WorldX, float WorldY) const
{
	const FVector Local = GetActorTransform().InverseTransformPosition(FVector(WorldX, WorldY, 0.f));
	return GetActorLocation().Z + SampleHeight(Local.X, Local.Y);
}

FColor ATerrainGenerator::PickColor(float AvgHeight, float SlopeZ, int32 FaceIndex) const
{
	// Small per-face variation gives the hand-made low-poly feel.
	const uint32 Hash = (uint32)FaceIndex * 2654435761u ^ (uint32)Seed * 97u;
	const float Jitter = ((Hash >> 8) & 0xFF) / 255.f * 0.12f - 0.06f;

	FLinearColor C;
	const float H = AvgHeight - WaterLevel;
	if (H < 60.f)                     C = FLinearColor(0.55f, 0.48f, 0.33f); // shore sand / mud
	else if (SlopeZ < 0.72f)          C = FLinearColor(0.33f, 0.31f, 0.29f); // steep rock
	else if (H < 1400.f)              C = FLinearColor(0.24f, 0.38f, 0.14f); // meadow grass
	else if (H < 2600.f)              C = FLinearColor(0.13f, 0.25f, 0.12f); // dark spruce forest floor
	else if (H < 3400.f)              C = FLinearColor(0.36f, 0.35f, 0.32f); // fell rock
	else                              C = FLinearColor(0.88f, 0.90f, 0.93f); // snow

	C.R = FMath::Clamp(C.R + Jitter, 0.f, 1.f);
	C.G = FMath::Clamp(C.G + Jitter, 0.f, 1.f);
	C.B = FMath::Clamp(C.B + Jitter, 0.f, 1.f);
	return C.ToFColor(false);
}

void ATerrainGenerator::Regenerate()
{
	if (!Mesh)
	{
		return;
	}

	const int32 N = FMath::Clamp(GridSize, 8, 512);
	const float Half = N * CellSize * 0.5f;

	// Height grid
	TArray<float> Heights;
	Heights.SetNumUninitialized((N + 1) * (N + 1));
	for (int32 y = 0; y <= N; ++y)
	{
		for (int32 x = 0; x <= N; ++x)
		{
			Heights[y * (N + 1) + x] = SampleHeight(x * CellSize - Half, y * CellSize - Half);
		}
	}

	// Flat shading: every triangle gets its own 3 vertices and a face normal.
	TArray<FVector> Vertices;
	TArray<int32> Triangles;
	TArray<FVector> Normals;
	TArray<FVector2D> UVs;
	TArray<FColor> Colors;
	TArray<FProcMeshTangent> Tangents;

	const int32 NumVerts = N * N * 6;
	Vertices.Reserve(NumVerts);
	Triangles.Reserve(NumVerts);
	Normals.Reserve(NumVerts);
	UVs.Reserve(NumVerts);
	Colors.Reserve(NumVerts);
	Tangents.Reserve(NumVerts);

	auto P = [&](int32 x, int32 y)
	{
		return FVector(x * CellSize - Half, y * CellSize - Half, Heights[y * (N + 1) + x]);
	};

	int32 FaceIndex = 0;
	auto AddTri = [&](const FVector& A, const FVector& B, const FVector& C)
	{
		// UE uses clockwise winding for front faces when viewed from the normal side.
		FVector Normal = FVector::CrossProduct(C - A, B - A).GetSafeNormal();
		if (Normal.Z < 0.f)
		{
			Normal = -Normal;
		}
		const FColor Color = PickColor((A.Z + B.Z + C.Z) / 3.f, Normal.Z, FaceIndex++);
		const FProcMeshTangent Tangent((B - A).GetSafeNormal(), false);

		const int32 Base = Vertices.Num();
		Vertices.Add(A); Vertices.Add(B); Vertices.Add(C);
		Triangles.Add(Base); Triangles.Add(Base + 1); Triangles.Add(Base + 2);
		for (const FVector& V : { A, B, C })
		{
			Normals.Add(Normal);
			UVs.Add(FVector2D(V.X / CellSize, V.Y / CellSize));
			Colors.Add(Color);
			Tangents.Add(Tangent);
		}
	};

	for (int32 y = 0; y < N; ++y)
	{
		for (int32 x = 0; x < N; ++x)
		{
			const FVector V00 = P(x, y);
			const FVector V10 = P(x + 1, y);
			const FVector V01 = P(x, y + 1);
			const FVector V11 = P(x + 1, y + 1);

			// Alternate the diagonal for a less regular look.
			if ((x + y) % 2 == 0)
			{
				AddTri(V00, V01, V11);
				AddTri(V00, V11, V10);
			}
			else
			{
				AddTri(V00, V01, V10);
				AddTri(V10, V01, V11);
			}
		}
	}

	Mesh->ClearAllMeshSections();
	Mesh->CreateMeshSection(0, Vertices, Triangles, Normals, UVs, Colors, Tangents, /*bCreateCollision*/ true);
	if (TerrainMaterial)
	{
		Mesh->SetMaterial(0, TerrainMaterial);
	}
}
