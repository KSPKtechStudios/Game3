// Copyright Epic Games, Inc. All Rights Reserved.

#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "game3GameMode.generated.h"

/**
 *  Simple GameMode for a third person game
 */
UCLASS(abstract)
class Agame3GameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	
	/** Constructor */
	Agame3GameMode();
};



