// Lo que la web sabe de los sectores mientras no exista el endpoint del backend (refleja sector-packs/*.yaml).
// Está fuera de mocks.ts para que la compilación de producción no arrastre los datos ni las cuentas de la demo.
import type { SectorAttribute } from './types'

const COMMON_ATTRS: SectorAttribute[] = [
  { key: 'local_alquilado', type: 'boolean', label: 'Mi local es alquilado' },
  { key: 'iva_exento', type: 'boolean', label: 'Mi actividad está exenta de IVA' },
]

export const sectorAttributes: Record<string, SectorAttribute[]> = {
  'TALLER-AUTOMOCION': [
    { key: 'genera_residuos_peligrosos', type: 'boolean', label: 'Genero residuos peligrosos (aceites, baterías, filtros)' },
    { key: 'tiene_extintores', type: 'boolean', label: 'Tengo extintores en el taller' },
    ...COMMON_ATTRS,
  ],
  'REFORMAS-CONSTRUCCION': [
    { key: 'subcontrata', type: 'boolean', label: 'Subcontrato o trabajo como subcontrata en obras' },
    { key: 'genera_rcd', type: 'boolean', label: 'Genero residuos de obra (escombros)' },
    ...COMMON_ATTRS,
  ],
  HOSTELERIA: [
    { key: 'tiene_terraza', type: 'boolean', label: 'Tengo terraza en la vía pública' },
    { key: 'pone_musica', type: 'boolean', label: 'Pongo música ambiente' },
    ...COMMON_ATTRS,
  ],
  'SANIDAD-CLINICAS': [
    { key: 'tiene_radiologia', type: 'boolean', label: 'Tengo equipo de rayos X' },
    { key: 'genera_residuos_sanitarios', type: 'boolean', label: 'Genero residuos sanitarios (agujas, material biológico)' },
    { key: 'profesionales_sanitarios', type: 'integer', label: 'Profesionales sanitarios en la clínica' },
    ...COMMON_ATTRS,
  ],
}

/** Sectores cargados (reflejan sector-packs/*.yaml). */
export const sectorPacks = [
  { code: 'COMMON-ES', name: 'Obligaciones comunes (España)', version: '0.2.0', rules: 21, extendsCommon: false },
  { code: 'TALLER-AUTOMOCION', name: 'Talleres de automoción', version: '0.1.0', rules: 5, extendsCommon: true },
  { code: 'REFORMAS-CONSTRUCCION', name: 'Reformas y construcción', version: '0.2.0', rules: 5, extendsCommon: true },
  { code: 'HOSTELERIA', name: 'Hostelería', version: '0.2.0', rules: 7, extendsCommon: true },
  { code: 'SANIDAD-CLINICAS', name: 'Clínicas sanitarias', version: '0.1.0', rules: 8, extendsCommon: true },
]
