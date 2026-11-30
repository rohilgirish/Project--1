import { describe,it,expect } from 'vitest';
import {labCases,evaluateCase,initialTrials} from '../features/labCatalog/cases';
describe('multidisciplinary synthetic training library',()=>{
 it('provides 100 distinct cases across nine disciplines',()=>{expect(labCases).toHaveLength(100);expect(new Set(labCases.map(c=>c.id)).size).toBe(100);expect(new Set(labCases.map(c=>c.discipline)).size).toBe(9);});
 for(const c of labCases){it(c.id+' baseline and missing data are handled correctly',()=>{const rows=initialTrials(c);expect(evaluateCase(c,rows[0]).status).toBe('within');expect(evaluateCase(c,rows[1]).status).not.toBe('within');expect(evaluateCase(c,rows[2]).status).toBe('incomplete');});}
 it('checks independently specified advanced reference values and explicit anomalies',()=>{for(const c of labCases.slice(30)){const rows=initialTrials(c);const good=evaluateCase(c,rows[0]);expect(good.value).not.toBeNull();expect(c.anomaly).toBeDefined();expect(evaluateCase(c,rows[1]).status).not.toBe('within');}});
 it('rejects nondecimal and nonfinite values',()=>{expect(evaluateCase(labCases[0],['0x10','2']).status).toBe('invalid');expect(evaluateCase(labCases[0],['1e999','2']).status).toBe('invalid');});
});
