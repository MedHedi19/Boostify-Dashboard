import { getDomainChoiceLabelsByIds } from "../Domains/getDomains";
import profilesFr from "./boosty_profiles-fr.json";
import profilesEn from "./boosty_profiles_en.json";
import profilesAr from "./boosty_profiles-ar.json";
import profilesDe from "./boosty_profiles-de.json";
import profilesEs from "./boosty_profiles-es.json";
import profilesIt from "./boosty_profiles-it.json";
import profilesJa from "./boosty_profiles-ja.json";
import profilesKo from "./boosty_profiles-ko.json";
import profilesPt from "./boosty_profiles-pt.json";
import profilesRu from "./boosty_profiles-ru.json";
import profilesTr from "./boosty_profiles-tr.json";
import profilesZh from "./boosty_profiles-zh.json";
import newProfilesFr from "../New Profiles/boosty_profiles-fr.json";
import newProfilesEn from "../New Profiles/boosty_profiles-en.json";
import newProfilesAr from "../New Profiles/boosty_profiles-ar.json";
import newProfilesDe from "../New Profiles/boosty_profiles-de.json";
import newProfilesEs from "../New Profiles/boosty_profiles-es.json";
import newProfilesIt from "../New Profiles/boosty_profiles-it.json";
import newProfilesJa from "../New Profiles/boosty_profiles-ja.json";
import newProfilesKo from "../New Profiles/boosty_profiles-ko.json";
import newProfilesPt from "../New Profiles/boosty_profiles-pt.json";
import newProfilesRu from "../New Profiles/boosty_profiles-ru.json";
import newProfilesTr from "../New Profiles/boosty_profiles-tr.json";
import newProfilesZh from "../New Profiles/boosty_profiles-zh.json";

type ProfileMap = Record<string, Record<string, Record<string, string[]>>>;

const PROFILES_BY_LANG: Record<string, ProfileMap> = {
  fr: profilesFr as ProfileMap,
  en: profilesEn as ProfileMap,
  ar: profilesAr as ProfileMap,
  de: profilesDe as ProfileMap,
  es: profilesEs as ProfileMap,
  esp: profilesEs as ProfileMap,
  it: profilesIt as ProfileMap,
  ja: profilesJa as ProfileMap,
  ko: profilesKo as ProfileMap,
  pt: profilesPt as ProfileMap,
  ru: profilesRu as ProfileMap,
  tr: profilesTr as ProfileMap,
  zh: profilesZh as ProfileMap,
};

const NEW_PROFILES_BY_LANG: Record<string, ProfileMap> = {
  fr: newProfilesFr as ProfileMap,
  en: newProfilesEn as ProfileMap,
  ar: newProfilesAr as ProfileMap,
  de: newProfilesDe as ProfileMap,
  es: newProfilesEs as ProfileMap,
  esp: newProfilesEs as ProfileMap,
  it: newProfilesIt as ProfileMap,
  ja: newProfilesJa as ProfileMap,
  ko: newProfilesKo as ProfileMap,
  pt: newProfilesPt as ProfileMap,
  ru: newProfilesRu as ProfileMap,
  tr: newProfilesTr as ProfileMap,
  zh: newProfilesZh as ProfileMap,
};

const DEFAULT_LANG = "fr";

/**
 * Look up legacy recommended jobs by guide indices + DISC letter.
 * Domain/specialty order must match domains-*.json and boosty_profiles-*.json.
 */
export function getRecommendedJobs(
  lang: string = "fr",
  domaine?: number | null,
  speciality?: number | null,
  discProfile?: string | null
): string[] {
  const profiles = PROFILES_BY_LANG[lang] ?? PROFILES_BY_LANG[DEFAULT_LANG];

  if (
    domaine == null ||
    speciality == null ||
    !discProfile ||
    typeof domaine !== "number" ||
    typeof speciality !== "number"
  ) {
    return [];
  }

  const domainKeys = Object.keys(profiles);
  const domainKey = domainKeys[domaine];
  if (!domainKey) return [];

  const specialtyKeys = Object.keys(profiles[domainKey] || {});
  const specialtyKey = specialtyKeys[speciality];
  if (!specialtyKey) return [];

  const jobs = profiles[domainKey][specialtyKey]?.[discProfile];
  return Array.isArray(jobs) ? jobs : [];
}

/**
 * Look up localized 2030-catalog jobs using stable domain and specialty IDs.
 */
export function getRecommendedJobsByIds(
  lang: string = "fr",
  domainCode?: string | null,
  specialtyId?: string | null,
  discProfile?: string | null
): string[] {
  const profiles =
    NEW_PROFILES_BY_LANG[lang] ?? NEW_PROFILES_BY_LANG[DEFAULT_LANG];

  if (!domainCode || !specialtyId || !discProfile) return [];

  const jobs = profiles?.[domainCode]?.[specialtyId]?.[discProfile];
  return Array.isArray(jobs) ? jobs : [];
}

/**
 * Unified job resolver selecting 2030 or legacy catalog based on user metadata.
 */
export function resolveUserRecommendedJobs(
  lang: string = "fr",
  user?: {
    domaine?: number | null;
    speciality?: number | null;
    domainCode?: string | null;
    specialtyId?: string | null;
    catalogVersion?: string | null;
  } | null,
  discProfile?: string | null
): string[] {
  if (!user || !discProfile) return [];

  const is2030 =
    user.catalogVersion === "2030" ||
    Boolean(user.domainCode && user.specialtyId);

  if (is2030) {
    let domainCode = user.domainCode;
    let specialtyId = user.specialtyId;

    if (!domainCode || !specialtyId) {
      const resolved = getDomainChoiceLabelsByIds(
        lang,
        domainCode,
        specialtyId,
        user.domaine,
        user.speciality
      );
      domainCode = resolved?.domainCode ?? domainCode;
      specialtyId = resolved?.specialtyId ?? specialtyId;
    }

    return getRecommendedJobsByIds(lang, domainCode, specialtyId, discProfile);
  }

  return getRecommendedJobs(lang, user.domaine, user.speciality, discProfile);
}
