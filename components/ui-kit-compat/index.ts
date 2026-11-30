// Compatibility layer for components that @gearbox-protocol/permissionless-ui
// had and @gearbox-protocol/ui-kit 4 does not. Each export keeps the
// permissionless-ui 2.0.1 public API on top of ui-kit primitives.
export { NextNavigationProvider, NextMarkdownViewer } from "./navigation";
export { SearchBar, type SearchBarProps } from "./search-bar";
export {
  TableEditable,
  TableCellAsset,
  TableCellUpdatable,
  UpdatedValue,
  type TableEditableAction,
  type TableCellAssetProps,
  type TableCellUpdatableProps,
  type UpdatedValueProps,
} from "./table";
export {
  VerticalTimeline,
  ConfirmationItem,
  type VerticalTimelineProps,
  type ConfirmationItemProps,
} from "./signatures";
export { ExpandablCall, type ExpandablCallProps } from "./expandable-call";
export {
  createLegalAgreementConfig,
  type LegalAgreementDialogConfig,
  type LegalAgreementDialogLinks,
} from "./legal-agreement";
export {
  Header,
  AppLogoLink,
  GearboxFooter,
  NavbarWithOverflow,
  PageLayout,
  useMobileMenu,
  type HeaderProps,
  type GearboxFooterProps,
  type NavbarOverflowItem,
  type NavbarWithOverflowProps,
  type PageLayoutProps,
} from "./layout";
