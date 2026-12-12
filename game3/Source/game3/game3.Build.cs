// Copyright Epic Games, Inc. All Rights Reserved.

using UnrealBuildTool;

public class game3 : ModuleRules
{
	public game3(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

		PublicDependencyModuleNames.AddRange(new string[] {
			"Core",
			"CoreUObject",
			"Engine",
			"InputCore",
			"EnhancedInput",
			"AIModule",
			"StateTreeModule",
			"GameplayStateTreeModule",
			"UMG",
			"Slate",
			"ProceduralMeshComponent"
		});

		PrivateDependencyModuleNames.AddRange(new string[] { });

		PublicIncludePaths.AddRange(new string[] {
			"game3",
			"game3/Variant_Platforming",
			"game3/Variant_Platforming/Animation",
			"game3/Variant_Combat",
			"game3/Variant_Combat/AI",
			"game3/Variant_Combat/Animation",
			"game3/Variant_Combat/Gameplay",
			"game3/Variant_Combat/Interfaces",
			"game3/Variant_Combat/UI",
			"game3/Variant_SideScrolling",
			"game3/Variant_SideScrolling/AI",
			"game3/Variant_SideScrolling/Gameplay",
			"game3/Variant_SideScrolling/Interfaces",
			"game3/Variant_SideScrolling/UI"
		});

		// Uncomment if you are using Slate UI
		// PrivateDependencyModuleNames.AddRange(new string[] { "Slate", "SlateCore" });

		// Uncomment if you are using online features
		// PrivateDependencyModuleNames.Add("OnlineSubsystem");

		// To include OnlineSubsystemSteam, add it to the plugins section in your uproject file with the Enabled attribute set to true
	}
}
