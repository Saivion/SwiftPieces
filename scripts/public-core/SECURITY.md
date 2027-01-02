# Security policy

## Report a vulnerability

Use [GitHub’s private reporting form](https://github.com/Saivion/SwiftPieces/security/advisories/new) or email [saivion@swiftpieces.com](mailto:saivion@swiftpieces.com). Keep security findings out of public issues and pull requests.

Include the affected package or component, version, file path or URL, a minimal reproduction and the impact. Remove credentials, license keys and personal information from logs and screenshots.

Expect an acknowledgement within 72 hours and an assessment within a week. Please allow time to prepare a fix before disclosing the issue. We credit valid reports in the release notes unless you prefer to remain anonymous.

## Scope and updates

This policy covers SwiftPieces components, the registry, the `swiftpieces` CLI, `@swiftpieces/brand` and the services at swiftpieces.com. Reports should demonstrate a concrete impact. A scanner warning alone may need more context.

We support current releases. Older tags do not receive patches. Installed components are copies in your project, so updating the CLI alone leaves those copies unchanged. Check the [changelog](https://swiftpieces.com/docs/changelog) and compare your local files with the corrected source before applying a fix.
