import { LegalAgreementDialog, LegalAgreementLink } from "@gearbox-protocol/ui-kit";
import type { ComponentProps } from "react";

/** ui-kit 4 does not re-export the config type by name, so derive it. */
export type LegalAgreementDialogConfig = ComponentProps<typeof LegalAgreementDialog>["config"];

export interface LegalAgreementDialogLinks {
  termsOfService: string;
  privacyNotice: string;
  riskDisclosure: string;
}

/**
 * Legal copy for the agreement dialog. ui-kit 4 ships only story fixtures for
 * it, so the wording is carried over verbatim from permissionless-ui 2.0.1.
 */
export function createLegalAgreementConfig(
  productName: string,
  links: LegalAgreementDialogLinks,
  options?: { agreeButtonText?: string },
): LegalAgreementDialogConfig {
  const tos = <LegalAgreementLink href={links.termsOfService}>Terms of Service</LegalAgreementLink>;
  const privacy = <LegalAgreementLink href={links.privacyNotice}>Privacy Notice</LegalAgreementLink>;
  const risk = (
    <LegalAgreementLink href={links.riskDisclosure}>Risk Disclosure Statement</LegalAgreementLink>
  );

  return {
    productName,
    notificationText: (
      <>
        Any use of and/or interaction with the {productName} is subject to the {tos} and {privacy},
        and acceptance of risks described in the {risk}.
      </>
    ),
    checkboxItems: [
      {
        id: "consent",
        content: (
          <>
            I agree to the {tos} and acknowledge the {privacy}. I have read the {risk} and I
            voluntarily assume all risks described in it.
          </>
        ),
      },
    ],
    agreeButtonText: options?.agreeButtonText,
  };
}
