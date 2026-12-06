export default function Remy(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-remy-school-link', passage: 'Riding School' },
    { widget: 'deadwood-reblooms-remy-captivity', passage: 'Livestock Cell Remy' },
    { widget: 'deadwood-reblooms-remy-estate-link', passage: 'Estate Approach' },
    { widget: 'deadwood-reblooms-remy-birth-reflection', passage: 'Pregnancy Birth Hospital 4' },
    { widget: 'deadwood-reblooms-remy-paternity-link', passage: 'Hospital Paternity Test' }
  );
}
