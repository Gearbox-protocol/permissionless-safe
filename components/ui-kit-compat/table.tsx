"use client";

import {
  Button,
  ExternalButton,
  Table,
  TableCell,
  TokenIcon,
  cn,
} from "@gearbox-protocol/ui-kit";
import { Pencil } from "lucide-react";
import { ReactNode } from "react";
import { Address } from "viem";

/* -------------------------------------------------------------- edit button */

interface EditButtonProps {
  onClick?: () => void;
  customButton?: ReactNode;
  children?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/** Pencil icon by default; renders its content instead when given any. */
function EditButton({
  onClick,
  customButton,
  children,
  disabled,
  className,
}: EditButtonProps) {
  const content = children || customButton;

  return (
    <div className={cn(content ? "px-4 py-2" : "px-2")}>
      <Button
        className={cn(
          content ? "p-0 h-fit hover:bg-accent/0" : "p-2 h-fit",
          className,
        )}
        variant="ghost"
        onClick={onClick}
        disabled={disabled}
      >
        {content ?? <Pencil size={16} className="size-4" />}
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------ updated value */

export interface UpdatedValueProps {
  oldValue?: string;
  newValue: string;
  onEdit?: () => void;
  isEditable?: boolean;
  customButton?: ReactNode;
  postfix?: string;
  disabled?: boolean;
  nowrap?: boolean;
}

/** Shows a value, striking through the previous one when it changed. */
export function UpdatedValue({
  oldValue,
  newValue,
  onEdit,
  isEditable = true,
  customButton,
  postfix,
  disabled = false,
  nowrap = false,
}: UpdatedValueProps) {
  const value = (
    <span className={nowrap ? "whitespace-nowrap" : ""}>
      {newValue}
      {postfix && <span className="text-muted-foreground"> {postfix}</span>}
    </span>
  );

  return (
    <div className="flex items-center ">
      <span className="flex items-center gap-2">
        {oldValue !== undefined && oldValue !== newValue ? (
          <>
            <span
              className={cn(
                "line-through text-muted-foreground",
                nowrap && "whitespace-nowrap",
              )}
            >
              {oldValue}
            </span>
            {" → "}
            {value}
          </>
        ) : (
          value
        )}
      </span>
      {isEditable && (
        <div className="flex-shrink-0">
          <EditButton
            onClick={onEdit}
            customButton={customButton}
            disabled={disabled}
          />
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- table cells */

export interface TableCellAssetProps {
  assetAddress: Address;
  symbol: string;
  comment?: string;
  explorerUrl?: string;
  iconSymbol?: string;
}

export function TableCellAsset({
  assetAddress,
  symbol,
  iconSymbol,
  comment,
  explorerUrl,
}: TableCellAssetProps) {
  return (
    <TableCell>
      <div className="flex items-center gap-3">
        <TokenIcon symbol={iconSymbol ?? symbol} size={24} />
        <div className="flex items-center gap-1">
          <div className="font-medium">{symbol}</div>
          {comment && (
            <div className="text-md text-muted-foreground">({comment})</div>
          )}
          {explorerUrl && (
            <ExternalButton url={`${explorerUrl}/address/${assetAddress}`} />
          )}
        </div>
      </div>
    </TableCell>
  );
}

export interface TableCellUpdatableProps extends UpdatedValueProps {
  className?: string;
  align?: "left" | "right" | "center";
}

export function TableCellUpdatable({
  className,
  align = "right",
  ...rest
}: TableCellUpdatableProps) {
  const justify = {
    left: "justify-start",
    right: "justify-end",
    center: "justify-center",
  }[align];

  return (
    <TableCell className={className}>
      <div className={`flex ${justify} w-full text-${align}`}>
        <UpdatedValue {...rest} />
      </div>
    </TableCell>
  );
}

/* ------------------------------------------------------------ editable table */

export interface TableEditableAction {
  text: string;
  onClick: () => void;
  loadingText?: string;
  isLoading?: boolean;
}

interface TableEditableProps {
  title: string;
  onNew?: () => void;
  newButtonText?: string;
  isLoading?: boolean;
  buttonLoadingText?: string;
  actions?: TableEditableAction[];
  children: ReactNode;
  disabled?: boolean;
}

export function TableEditable({
  title,
  onNew,
  newButtonText = "New",
  buttonLoadingText = "Adding...",
  isLoading,
  actions,
  children,
  disabled = false,
}: TableEditableProps) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">{title}</h2>
        <div className="flex items-center gap-2">
          {onNew && (
            <Button
              size="md"
              variant="outline"
              onClick={onNew}
              disabled={isLoading || disabled}
            >
              {isLoading ? buttonLoadingText : newButtonText}
            </Button>
          )}
          {actions?.map((action, i) => (
            <Button
              size="md"
              variant="outline"
              key={i}
              onClick={action.onClick}
              disabled={action.isLoading || disabled}
            >
              {action.isLoading
                ? (action.loadingText ?? "Loading...")
                : action.text}
            </Button>
          ))}
        </div>
      </div>
      <Table>{children}</Table>
    </div>
  );
}
