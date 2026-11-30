import { describe,it,expect } from 'vitest';
import {labCases,evaluateCase,initialTrials} from '../features/labCatalog/cases';
describe('multidisciplinary synthetic training library',()=>{
 it('provides 30 distinct cases across four disciplines',()=>{expect(labCases).toHaveLength(30);expect(new Set(labCases.map(c=>c.id)).size).toBe(30);expect(new Set(labCases.map(c=>c.discipline)).size).toBe(4);});
 for(const c of labCases){it(c.id+' baseline and missing data are handled correctly',()=>{const rows=initialTrials(c);expect(evaluateCase(c,rows[0]).status).toBe('within');expect(evaluateCase(c,rows[1]).status).not.toBe('within');expect(evaluateCase(c,rows[2]).status).toBe('incomplete');});}
 it('rejects nondecimal and nonfinite values',()=>{expect(evaluateCase(labCases[0],['0x10','2']).status).toBe('invalid');expect(evaluateCase(labCases[0],['1e999','2']).status).toBe('invalid');});
});
