# Direct quote intake (draft; not live)

This branch adds /quote.php only. It does not modify the website forms, publish the branch, install packages in production, or enable SMTP. The route returns HTTP 503 for otherwise valid submissions without an explicitly enabled private configuration. Keep the current WhatsApp and email options until rollout is verified.

## Hostinger setup

1. Confirm this domain serves PHP 8.2 or later on its HTTPS web hosting. If it is static-only, do not deploy the route there.
2. In a directory accessible only to the hosting account, **outside every public_html and every other public document root**, install the currently supported PHPMailer 7 release with Composer: `composer require phpmailer/phpmailer:^7`. Keep Composer files and vendor entirely in that private directory. Review Composer's audit result and use the lock file for reproducible installations. No credentials go in Composer or Git.
3. Name that directory `lmt-quote-private` next to the domain's `public_html`. Use the physical sibling, not a symlink. With no process variable, the route accepts only this exact canonical sibling and only when it resides at the document root. Optionally set `LMT_QUOTE_PRIVATE_DIR` in the PHP server process to an absolute private directory instead. Never place config or vendor under a public web root.
4. Make only the PHP hosting account able to read the directory and config, and able to write the quota file. Add `config.php` there using the following shape. Start at `enabled => false` and enter the secrets only on the host. The sender must be the dedicated authenticated Hostinger mailbox website@learningmoroccotours.com. Use a new randomly generated secret of at least 32 bytes for the rate checks.

```php
<?php
return [
    'enabled' => false,
    'smtp_user' => 'website@learningmoroccotours.com',
    'smtp_password' => 'REPLACE_ON_HOST_ONLY',
    'rate_secret' => 'REPLACE_ON_HOST_ONLY',
];
```

The route uses authenticated SSL SMTP on Hostinger. It never accepts a recipient, SMTP address, or sender from the form. It sends only to **learning@exploremoroccodmc.com**. No auto-replies, copies, or leads are stored by application code. The private quota file stores daily counters and a keyed IP digest, not enquiry text. Old buckets are discarded at the next successful limit check. The SMTP relay and mailbox have their own handling and retention. Do not request personal data about students or special-category details in this public form; cover the recipient and processing in the privacy notice.

The PHP route permits 40 evaluated attempts per UTC day globally, four per peer IP, and one per peer IP every 45 seconds. If the host presents one common reverse-proxy IP as REMOTE_ADDR, establish a trusted host-level real-IP policy before enabling, rather than trusting client-supplied forwarding headers. For public exposure use Hostinger/WAF rate limiting as an outer guard, and review denied-request patterns without logging request bodies. Do not use this simple file-based limiter on multiple unsynchronised PHP instances.

## Frontend contract and verification

- First verify PHP processes the file, then deploy the route without linking it from the site. No `GET` or cross-origin support: submit JSON from `https://learningmoroccotours.com` to its own relative path `/quote.php`.
- Required JSON strings: `name`, `org`, `email`, `language` (en/fr/es/de). Optional: `phone`, `type`, `size`, `dates`, `budget`, `message`; when rendered, `website` is a hidden honeypot and must be blank. Keep the form limit at or below the route limits. Avoid collecting sensitive student information.
- Read the HTTP status and JSON. `202 {"ok":true,"code":"accepted"}` means SMTP accepted the message, not guaranteed mailbox delivery. Suggested confirmation after commissioning: “Your request was submitted.” `422` means correct the fields, `429` means slow down, and `503` or a network error means retain the entered fields and show email and WhatsApp as explicit alternatives. Do not automatically send to a different channel or retry an ambiguous request.
- Before publishing any frontend change, lint with `php -l quote.php`. Verify that GET yields 405; a POST from the configured origin with an invalid field yields 422; a valid-form POST with the private flag off yields 503. Check that the response is JSON and never displays or returns PHP source.
- Make a single enabled test with synthetic data and an internal company-controlled reply address, on the production hostname before linking the route. Confirm 202 and verify the distinctive test message actually arrives in Learning's inbox with the appropriate reply-to, including a useful check of SPF/DKIM/DMARC results. Do not use real prospect data for commissioning. If not verified, disable the private flag and keep the existing fallback.
- Enable the direct option in each language only after that test. Keep email and WhatsApp visible. On failure disable the private flag and restore the old primary actions.
