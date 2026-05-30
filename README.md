# Vampiro OBS Overlay

Módulo para Foundry VTT v13.

## O que faz

Cria uma janela dentro do Foundry com os dados de jogadores para você recortar no OBS.

Atualiza automaticamente quando a ficha muda:

- Fome: `system.hunger.value`
- Vitalidade: `system.health.superficial`, `system.health.aggravated`, `system.health.max`
- Vontade: `system.willpower.superficial`, `system.willpower.aggravated`, `system.willpower.max`

## Como instalar

1. Extraia a pasta `vampiro-obs-overlay`
2. Coloque em:
   `FoundryVTT/Data/modules/`
3. Reinicie o Foundry
4. Ative o módulo no mundo

## Como abrir a janela

Depois de ativar, há duas opções:

1. Clicar no botão **OBS** nos controles da cena.
2. Abrir o console do navegador com F12 e digitar:

```js
game.vampiroOBS.open()
```

## Como configurar personagens

Abra:

`vampiro-obs-overlay/scripts/obs-overlay.js`

Edite o bloco `PLAYER_CONFIG`.

O campo mais importante é:

```js
actorName: "Velvet"
```

Ele deve bater com o nome da ficha no Foundry.
