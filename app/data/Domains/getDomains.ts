import domainsFr from "./domains-fr.json";
import domainsEn from "./domains-en.json";
import domainsAr from "./domains-ar.json";
import domainsDe from "./domains-de.json";
import domainsEs from "./domains-es.json";
import domainsIt from "./domains-it.json";
import domainsJa from "./domains-ja.json";
import domainsKo from "./domains-ko.json";
import domainsPt from "./domains-pt.json";
import domainsRu from "./domains-ru.json";
import domainsTr from "./domains-tr.json";
import domainsZh from "./domains-zh.json";
import newDomainsFr from "../New Domains/domains-fr.json";
import newDomainsEn from "../New Domains/domains-en.json";
import newDomainsAr from "../New Domains/domains-ar.json";
import newDomainsDe from "../New Domains/domains-de.json";
import newDomainsEs from "../New Domains/domains-es.json";
import newDomainsIt from "../New Domains/domains-it.json";
import newDomainsJa from "../New Domains/domains-ja.json";
import newDomainsKo from "../New Domains/domains-ko.json";
import newDomainsPt from "../New Domains/domains-pt.json";
import newDomainsRu from "../New Domains/domains-ru.json";
import newDomainsTr from "../New Domains/domains-tr.json";
import newDomainsZh from "../New Domains/domains-zh.json";

export interface LegacyDomain {
  label: string;
  specialties: string[];
}

export interface NewSpecialty {
  id: string;
  label: string;
}

export interface NewDomain {
  code: string;
  label: string;
  specialties: NewSpecialty[];
}

const DOMAINS_BY_LANG: Record<string, LegacyDomain[]> = {
  fr: domainsFr.domains,
  en: domainsEn.domains,
  ar: domainsAr.domains,
  de: domainsDe.domains,
  es: domainsEs.domains,
  esp: domainsEs.domains,
  it: domainsIt.domains,
  ja: domainsJa.domains,
  ko: domainsKo.domains,
  pt: domainsPt.domains,
  ru: domainsRu.domains,
  tr: domainsTr.domains,
  zh: domainsZh.domains,
};

const NEW_DOMAINS_BY_LANG: Record<string, NewDomain[]> = {
  fr: newDomainsFr.domains,
  en: newDomainsEn.domains,
  ar: newDomainsAr.domains,
  de: newDomainsDe.domains,
  es: newDomainsEs.domains,
  esp: newDomainsEs.domains,
  it: newDomainsIt.domains,
  ja: newDomainsJa.domains,
  ko: newDomainsKo.domains,
  pt: newDomainsPt.domains,
  ru: newDomainsRu.domains,
  tr: newDomainsTr.domains,
  zh: newDomainsZh.domains,
};

const DEFAULT_LANG = "fr";

/**
 * Returns legacy domain/specialty list for the active language.
 */
export function getDomains(lang: string = "fr"): LegacyDomain[] {
  return DOMAINS_BY_LANG[lang] ?? DOMAINS_BY_LANG[DEFAULT_LANG];
}

/**
 * Returns localized 2030 domain/specialty list for the active language.
 */
export function getNewDomains(lang: string = "fr"): NewDomain[] {
  return NEW_DOMAINS_BY_LANG[lang] ?? NEW_DOMAINS_BY_LANG[DEFAULT_LANG];
}

/** Resolve legacy stored indices to localized labels. */
export function getDomainChoiceLabels(
  lang: string = "fr",
  domaine?: number | null,
  speciality?: number | null
) {
  if (domaine == null || typeof domaine !== "number") return null;
  const domains = getDomains(lang);
  const domain = domains[domaine];
  if (!domain) return null;

  let specialtyLabel: string | null = null;
  if (speciality != null && typeof speciality === "number" && domain.specialties) {
    specialtyLabel = domain.specialties[speciality] ?? null;
  }

  return {
    domainLabel: domain.label,
    specialtyLabel,
  };
}

/** Resolve 2030 stable IDs (or fallback indices in the 2030 catalog) to localized labels. */
export function getDomainChoiceLabelsByIds(
  lang: string = "fr",
  domainCode?: string | null,
  specialtyId?: string | null,
  domaineIndex?: number | null,
  specialityIndex?: number | null
) {
  const domains = getNewDomains(lang);
  const domain =
    (domainCode ? domains.find((d) => d.code === domainCode) : undefined) ??
    (domaineIndex != null && typeof domaineIndex === "number"
      ? domains[domaineIndex]
      : undefined);

  if (!domain) return null;

  const specialty =
    (specialtyId
      ? domain.specialties?.find((s) => s.id === specialtyId)
      : undefined) ??
    (specialityIndex != null && typeof specialityIndex === "number"
      ? domain.specialties?.[specialityIndex]
      : undefined);

  return {
    domainLabel: domain.label,
    specialtyLabel: specialty?.label ?? null,
    domainCode: domain.code,
    specialtyId: specialty?.id ?? null,
  };
}

/** Unified resolver choosing between 2030 and legacy catalogs based on user metadata. */
export function resolveUserDomainChoice(
  lang: string = "fr",
  user?: {
    domaine?: number | null;
    speciality?: number | null;
    domainCode?: string | null;
    specialtyId?: string | null;
    catalogVersion?: string | null;
  } | null
) {
  if (!user) return { is2030: false, labels: null };

  const is2030 =
    user.catalogVersion === "2030" ||
    Boolean(user.domainCode && user.specialtyId);

  const labels = is2030
    ? getDomainChoiceLabelsByIds(
        lang,
        user.domainCode,
        user.specialtyId,
        user.domaine,
        user.speciality
      )
    : getDomainChoiceLabels(lang, user.domaine, user.speciality);

  return { is2030, labels };
}
