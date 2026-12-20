import { useLanguage } from '../LanguageContext';
import { COMPANY } from '../legal/companyInfo';
import LegalLayout, { Fill, LegalSection } from './LegalLayout';

export default function Impressum() {
  const { t } = useLanguage();
  const c = COMPANY;

  return (
    <LegalLayout title={t('legal_imprint_title')} path="/impressum">
      <LegalSection title={t('imp_provider')}>
        <address className="not-italic text-[var(--ag-ink)] leading-relaxed">
          <Fill value={c.name} label="Firmenname" />
          <br />
          <Fill value={c.street} label="Straße und Hausnummer" />
          <br />
          <Fill value={c.postalCode} label="PLZ" /> <Fill value={c.city} label="Ort" />
          <br />
          {c.country}
        </address>
        <p>
          {t('imp_represented')}: <Fill value={c.managingDirectors} label="Geschäftsführer" />
        </p>
      </LegalSection>

      <LegalSection title={t('imp_contact')}>
        <p>
          {t('imp_phone')}:{' '}
          {c.phone ? <a className="text-[var(--ag-ink)] underline" href={`tel:${c.phone.replace(/\s+/g, '')}`}>{c.phone}</a> : <Fill label="Telefonnummer" />}
          <br />
          {t('imp_email')}:{' '}
          {c.email ? <a className="text-[var(--ag-ink)] underline" href={`mailto:${c.email}`}>{c.email}</a> : <Fill label="E-Mail-Adresse" />}
        </p>
      </LegalSection>

      <LegalSection title={t('imp_register')}>
        <p>
          {t('imp_register_court')}: <Fill value={c.registerCourt} label="Registergericht" />
          <br />
          {t('imp_register_number')}: <Fill value={c.registerNumber} label="HRB-Nummer" />
        </p>
        <p>
          {t('imp_vat')}: <Fill value={c.vatId} label="USt-IdNr." />
        </p>
      </LegalSection>

      {(c.creditPermit || c.supervisoryAuthority) && (
        <LegalSection title={t('imp_permit')}>
          <p>
            {c.creditPermit}
            {c.creditPermit && c.supervisoryAuthority && <br />}
            {c.supervisoryAuthority}
          </p>
        </LegalSection>
      )}

      <LegalSection title={t('imp_responsible')}>
        <p>
          <Fill value={c.contentResponsible} label="Name und Anschrift" />
        </p>
      </LegalSection>

      <LegalSection title={t('imp_dispute')}>
        <p>{c.participatesInConsumerArbitration ? t('imp_dispute_yes') : t('imp_dispute_no')}</p>
      </LegalSection>
    </LegalLayout>
  );
}
