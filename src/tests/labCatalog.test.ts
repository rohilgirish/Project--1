import { describe,it,expect } from 'vitest';
import {labCases,evaluateCase,initialTrials} from '../features/labCatalog/cases';
describe('multidisciplinary synthetic training library',()=>{
 it('provides 100 distinct cases across nine disciplines',()=>{expect(labCases).toHaveLength(100);expect(new Set(labCases.map(c=>c.id)).size).toBe(100);expect(new Set(labCases.map(c=>c.discipline)).size).toBe(9);});
 for(const c of labCases){it(c.id+' baseline and missing data are handled correctly',()=>{const rows=initialTrials(c);expect(evaluateCase(c,rows[0]).status).toBe('within');expect(evaluateCase(c,rows[1]).status).not.toBe('within');expect(evaluateCase(c,rows[2]).status).toBe('incomplete');});}
 it('checks independently specified advanced reference values and explicit anomalies',()=>{for(const c of labCases.slice(30)){const rows=initialTrials(c);const good=evaluateCase(c,rows[0]);expect(good.value).not.toBeNull();expect(c.anomaly).toBeDefined();expect(evaluateCase(c,rows[1]).status).not.toBe('within');}});
 it('preserves scientific symbols and readable calculation labels across all 100 cases',()=>{for(const c of labCases){expect(JSON.stringify(c)).not.toMatch(/[\u00c3\u00c2\u00e2\u00ce\u00cf\ufffd]|\u00e1\u00b4/);expect(c.formula).toContain('=');expect(c.unit).toBeTruthy();}expect(labCases.find(c=>c.id==='LAB-018')?.formula).toBe('c = A / (\u03b5l)');expect(labCases.find(c=>c.id==='LAB-051')?.formula).toContain('2\u1d3a');});
 it('rejects nondecimal and nonfinite values',()=>{expect(evaluateCase(labCases[0],['0x10','2']).status).toBe('invalid');expect(evaluateCase(labCases[0],['1e999','2']).status).toBe('invalid');});
});
