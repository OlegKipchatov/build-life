# BuildLife project rules

## OpenSpec approval gate

- Store canonical application specifications in `openspec/specs/` and proposed changes in `openspec/changes/<change-id>/`.
- For every application change, prepare a proposal, behavioral scenarios and a task checklist. Record technical decisions and migration details when relevant.
- Obtain explicit approval from the project owner before starting implementation for the change. A drafted specification, branch, pull request or generic request to continue does not constitute approval.
- If approved behavior changes during implementation, update the proposal and get the revised scope approved before implementing it.
- Verify the implementation against its approved scenarios, then archive the change and update the canonical specifications.

## Mobile input typography

- All mobile input controls must use a computed font size of **16px**, never smaller. This includes input, textarea, select, editable text, and custom select/multiselect triggers in every page, modal, and bottom sheet.
- Apply this rule to narrow viewports and touch devices, including landscape orientation.
- Keep the central mobile-input-typography rule in src/App.module.css. Do not override it with smaller component styles or use transforms to shrink editable text.
- Preserve pinch zoom. Do not add user-scalable=no or maximum-scale=1 to work around focus zoom.
- When adding or changing a form, verify its mobile input font size remains 16px.

## JavaScript

- Use arrow functions.

## Architecture and checkpoints

- React + TypeScript, TanStack Router (hash history), HeroUI. Use CSS Modules for application styling; Tailwind is only HeroUI style build infrastructure.
- Preserve compatibility with buildlife-v1 until an approved migration covers existing data. In the legacy model, tasks are centralized and milestone progress depends only on steps. For approved new behavior, follow the corresponding OpenSpec change.
- Mobile controls, including custom select triggers, must remain 16px.
- Commit and push logical checkpoints to the active implementation PR; do not leave completed work only in the temporary workspace. Do not merge without user instruction.
- Run npm test and npm run build before publication.
- After each completed application change, publish a private BuildLife preview from the current implementation PR and include the updated URL in the handoff.

## Цвета интерфейса
- Каталог примитивов и семантических переменных находится в src/colors.css. Компоненты, состояния и адаптеры HeroUI используют семантические переменные --color-*.
- Для каждой UI-спецификации опишите роли, применимые интерактивные состояния, обе темы и контраст. Изменение каталога требует утверждённого OpenSpec.
- Статические цвета HTML и manifest повторяют светлый background. Векторный знак использует brand. PNG-иконки экспортируются из этого знака. Внешние зависимости и исторические макеты docs не являются исходниками интерфейса.
- Запускайте npm test для проверки токенов перед публикацией.

На мобильных экранах задавайте верхний отступ страницы в общей оболочке: safe-area-inset-top плюс 24 px. Календарь занимает всю доступную ширину; внутренние отступы элементов управления задаются отдельно.
