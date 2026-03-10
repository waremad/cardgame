# TODO - Card Text Auto-Sizing Implementation

## Task
Implement auto-sizing for card text elements:
- name: ≤15 chars = scale down, 16+ chars = wrap
- ruby: scale only (no wrap), smaller than name
- text: wrap + scale to fit
- number: 4+ chars = scale width only

## Steps

- [x] 1. Update style.css - Enable word-wrap for `.card-name`
- [x] 2. Update game.js - Add new auto-sizing functions:
  - [x] autoAdjustName(element) - for name with wrap
  - [x] autoAdjustRuby(element) - for ruby (scale only)
  - [x] autoAdjustText(element) - for text (wrap + scale)
  - [x] autoAdjustNumber(element) - for number (width scale only)
- [x] 3. Update game.js - Update render() to apply appropriate functions

