export const ZIP_NAME = "sfe4-spec-test.zip";
export const TESTS_NAME = "TESTS.md";

/**
 * The name and the stage of the specification, as the PDF shows them.
 */
export const SPEC_FORMAT = "SpessaSynth SFe 4.0";
export const SPEC_STAGE = "Release Candidate 2";
export const SPEC_TITLE = `${SPEC_FORMAT} ${SPEC_STAGE}`;

/**
 * The PDF is named after the version and the stage above, so change it with them.
 */
export const SPEC_PDF_NAME = "spessasynth-sfe-specification-4-0-rc2.pdf";

/**
 * A page that only redirects to the PDF. Links from outside the site point here, so they keep working when the
 * PDF gets a new name.
 */
export const SPEC_PDF_REDIRECT = "pdf-spec.html";

/**
 * The pages of the site.
 */
export const PAGES = {
    home: "index.html",
    spec: "spec.html",
    tests: "tests.html"
} as const;

export type PageName = keyof typeof PAGES;

export const CORE_URL = "https://github.com/spessasus/spessasynth_core";
export const SITE_URL = "https://spessasus.github.io/spessasynth_sfe/";
export const REPOSITORY_URL = "https://github.com/spessasus/spessasynth_sfe";

/**
 * The SpessaSynth logo, from the SpessaSynth repository as the READMEs of the project link it.
 */
export const LOGO_URL =
    "https://raw.githubusercontent.com/spessasus/SpessaSynth/refs/heads/master/src/website/spessasynth_logo_rounded.png";
