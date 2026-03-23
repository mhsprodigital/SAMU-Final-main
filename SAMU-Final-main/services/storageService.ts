import { Employee, ShiftAssignment, UnitStructure, ShiftDefinition } from '../types';
import { SHIFT_DEFINITIONS as DEFAULT_SHIFT_DEFINITIONS, LEGEND_GLOSSARY as DEFAULT_LEGEND_GLOSSARY } from '../constants';

const EMPLOYEES_KEY = 'sis_escala_employees';
const ASSIGNMENTS_KEY = 'sis_escala_assignments';
const UNITS_KEY = 'sis_escala_units';
const HOURS_KEY = 'sis_escala_hours';
const SHIFT_DEFS_KEY = 'sis_escala_shift_defs';
const GLOSSARY_KEY = 'sis_escala_glossary';
const RULES_TITLE_KEY = 'sis_escala_rules_title';
const RULES_DESC_KEY = 'sis_escala_rules_desc';

const API_BASE = 'http://localhost:3001/api/store';

export const getShiftDefinitions = (): Record<string, ShiftDefinition> => {
    localStorage.removeItem(SHIFT_DEFS_KEY); // Force clear corrupted cache if exists
    return DEFAULT_SHIFT_DEFINITIONS;
};

export const saveShiftDefinitions = (defs: Record<string, ShiftDefinition>): void => {
    // No longer save to localStorage to preserve source of truth in constants.ts
    syncToSql();
};

export const getGlossary = (): Record<string, string> => {
    try {
        const data = localStorage.getItem(GLOSSARY_KEY);
        return data ? JSON.parse(data) : DEFAULT_LEGEND_GLOSSARY;
    } catch (e) {
        return DEFAULT_LEGEND_GLOSSARY;
    }
};

export const saveGlossary = (glossary: Record<string, string>): void => {
    localStorage.setItem(GLOSSARY_KEY, JSON.stringify(glossary));
    syncToSql();
};

export const getRulesTitle = (): string => {
    return localStorage.getItem(RULES_TITLE_KEY) || 'Banco de Conhecimento - Portaria nº 321/2023';
};

export const saveRulesTitle = (title: string): void => {
    localStorage.setItem(RULES_TITLE_KEY, title);
    syncToSql();
};

export const getRulesDesc = (): string => {
    return localStorage.getItem(RULES_DESC_KEY) || 'Consulta de legendas e horários oficiais da SES-DF.';
};

export const saveRulesDesc = (desc: string): void => {
    localStorage.setItem(RULES_DESC_KEY, desc);
    syncToSql();
};

const DEFAULT_UNITS: UnitStructure[] = [
    { id: '1', name: 'Hospital de Base (HBDF)', sectors: ['UTI Adulto', 'Pronto Socorro', 'Enfermaria A'] },
    { id: '2', name: 'Hospital Materno Infantil (HMIB)', sectors: ['Centro Obstétrico', 'Pediatria', 'Neonatologia'] },
    { id: '3', name: 'UBS 01 Asa Sul', sectors: ['Estratégia Saúde da Família', 'Sala de Vacina'] },
    { id: '4', name: 'UPA Núcleo Bandeirante', sectors: ['Classificação de Risco', 'Box de Emergência'] }
];

const DEFAULT_HOURS = [20, 30, 40];

export const getEmployees = (): Employee[] => {
    try {
        const data = localStorage.getItem(EMPLOYEES_KEY);
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.error("Error loading employees", e);
        return [];
    }
};

export const saveEmployee = (employee: Employee): void => {
    const current = getEmployees();
    const existingIndex = current.findIndex(e => e.id === employee.id);
    if (existingIndex >= 0) {
        current[existingIndex] = employee;
    } else {
        current.push(employee);
    }
    localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(current));
    syncToSql();
};

export const deleteEmployee = (id: string): void => {
    const current = getEmployees();
    const updated = current.filter(e => e.id !== id);
    localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(updated));
    
    // Fix: Remove employee assignments
    const currentAssignments = getAssignments();
    const updatedAssignments = currentAssignments.filter(a => a.employeeId !== id);
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(updatedAssignments));

    syncToSql();
};

export const getAssignments = (): ShiftAssignment[] => {
    try {
        const data = localStorage.getItem(ASSIGNMENTS_KEY);
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.error("Error loading assignments", e);
        return [];
    }
};

export const saveAssignments = (assignments: ShiftAssignment[]): void => {
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
    syncToSql();
};

export const getUnits = (): UnitStructure[] => {
    try {
        const data = localStorage.getItem(UNITS_KEY);
        return data ? JSON.parse(data) : DEFAULT_UNITS;
    } catch (e) {
        return DEFAULT_UNITS;
    }
};

export const saveUnits = (units: UnitStructure[]): void => {
    localStorage.setItem(UNITS_KEY, JSON.stringify(units));
    syncToSql();
};

export const getContractHoursOptions = (): number[] => {
    try {
        const data = localStorage.getItem(HOURS_KEY);
        return data ? JSON.parse(data) : DEFAULT_HOURS;
    } catch (e) {
        return DEFAULT_HOURS;
    }
};

export const saveContractHoursOptions = (hours: number[]): void => {
    localStorage.setItem(HOURS_KEY, JSON.stringify(hours));
    syncToSql();
};

export const clearAllData = () => {
    localStorage.removeItem(EMPLOYEES_KEY);
    localStorage.removeItem(ASSIGNMENTS_KEY);
    localStorage.removeItem(UNITS_KEY);
    localStorage.removeItem(HOURS_KEY);
    syncToSql();
};

// Removed redundant getGoogleScriptUrl / saveGoogleScriptUrl as we no longer use Google Sheets

export const syncToSql = async (): Promise<void> => {
    try {
        const payload = {
            employees: getEmployees(),
            assignments: getAssignments(),
            settings: {
                units: getUnits(),
                hours: getContractHoursOptions()
            },
            rules: {
                title: getRulesTitle(),
                desc: getRulesDesc(),
                glossary: getGlossary(),
                shiftDefs: getShiftDefinitions()
            }
        };

        // Salva tudo na chave "app_data" da tabela SQLite para sincronia rápida e livre de erros
        await fetch(`${API_BASE}/app_data`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: payload })
        });
    } catch (e) {
        console.error("Erro na sincronização local com SQLite", e);
    }
};

export const syncFromSql = async (): Promise<boolean> => {
    try {
        const response = await fetch(`${API_BASE}/app_data`);
        if (!response.ok) return false;
        
        const result = await response.json();
        
        if (result.success && result.data) {
            const data = result.data;
            if (data.employees && data.employees.length > 0) {
                localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(data.employees));
            }
            if (data.assignments && data.assignments.length > 0) {
                localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(data.assignments));
            }
            if (data.settings) {
                if (data.settings.units) localStorage.setItem(UNITS_KEY, JSON.stringify(data.settings.units));
                if (data.settings.hours) localStorage.setItem(HOURS_KEY, JSON.stringify(data.settings.hours));
            }
            if (data.rules) {
                if (data.rules.title) localStorage.setItem(RULES_TITLE_KEY, data.rules.title);
                if (data.rules.desc) localStorage.setItem(RULES_DESC_KEY, data.rules.desc);
                if (data.rules.glossary) localStorage.setItem(GLOSSARY_KEY, JSON.stringify(data.rules.glossary));
                if (data.rules.shiftDefs) localStorage.setItem(SHIFT_DEFS_KEY, JSON.stringify(data.rules.shiftDefs));
            }
            return true;
        }
        return false;
    } catch (e) {
        console.error("Erro na leitura local do SQLite", e);
        return false;
    }
};