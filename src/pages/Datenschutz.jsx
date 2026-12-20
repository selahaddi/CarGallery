import { useLanguage } from '../LanguageContext';
import { COMPANY } from '../legal/companyInfo';
import { getPrivacySections } from '../legal/privacyContent';
import LegalLayout, { Fill, LegalSection } from './LegalLayout';

export default function Datenschutz() {
  const { t, language } = useLanguage();
  const c = COMPANY;
  const sections = getPrivacySections(language, c);

  return (
    <LegalLayout title={t('legal_privacy_title')} path="/datenschutz" lastUpdated={c.privacyLastUpdated}>
      {sections.map((sec) =>
        sec.id === 'controller' ? (
          <LegalSection key={sec.id} title={sec.h}>
            <address className="not-italic text-[var(--ag-ink)] leading-relaxed">
              <Fill value={c.name} label="Firmenname" />
              <br />
              <Fill value={c.street} label="Straße und Hausnummer" />
              <br />
              <Fill value={c.postalCode} label="PLZ" /> <Fill value={c.city} label="Ort" />, {c.country}
              <br />
              {t('imp_email')}: <Fill value={c.email} label="E-Mail-Adresse" />
              <br />
              {t('imp_phone')}: <Fill value={c.phone} label="Telefonnummer" />
            </address>
            {c.dataProtectionOfficer && (
              <p>
                {t('privacy_dpo')}: {c.dataProtectionOfficer}
              </p>
            )}
          </LegalSection>
        ) : (
          <LegalSection key={sec.id} title={sec.h}>
            {sec.p.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </LegalSection>
        )
      )}
    </LegalLayout>
  );
}
