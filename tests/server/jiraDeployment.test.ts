import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as jira from '../../src/server/jira.js';
import { completeDeploymentLinks, createDeployment, updateDeployment } from '../../src/server/jiraDeployment.js';

const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ged-trm-'));
let temporary: string;
beforeEach(() => { temporary=dir(); vi.stubEnv('APPDATA',temporary); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); fs.rmSync(temporary,{recursive:true,force:true}); });
const draft = () => ({ id:randomUUID(), type:'PRD', title:'PROD Farm1 Deployment - Release', time:'2026-12-15T22:15',
  description:'* Execute on Farm1', sources:['https://jira.tc-gaming.co/jira/browse/TRM-7?x=1','trm-7','TCG-8'] });
const project = {issueTypes:[{id:'11',name:'PRD Release Ticket'},{id:'12',name:'SIT Release Ticket'}],components:[{id:'24',name:'GED.LGS'}]};
const token = 'fixture';

it.each([['PRD','11'],['SIT','12']])('creates %s with the fixed fields, validates distinct sources and reuses the returned key', async(type,id) => {
  const req = vi.spyOn(jira,'requestJira').mockResolvedValueOnce(project).mockResolvedValueOnce({}).mockResolvedValueOnce({})
    .mockResolvedValueOnce({key:'TRM-38'});
  const body = {...draft(),type};
  const result = await createDeployment(body,token);
  expect(result).toEqual({key:'TRM-38',url:'https://jira.tc-gaming.co/jira/browse/TRM-38',sources:['TRM-7','TCG-8']});
  expect(req.mock.calls[1][0].pathname).toMatch(/\/issue\/TRM-7$/);
  expect(req.mock.calls[2][0].pathname).toMatch(/\/issue\/TCG-8$/);
  expect(req.mock.calls[3].slice(1)).toEqual([token,'POST',{
    fields:{project:{key:'TRM'},issuetype:{id},components:[{id:'24'}],summary:body.title,description:body.description,
      customfield_10200:'2026-12-15T22:15:00.000+0800',customfield_10700:{value:'PROD'}},
    update:{issuelinks:[{add:{type:{name:'Relates'},outwardIssue:{key:'TRM-7'}}}]}
  }]);
  expect(await createDeployment(body,token)).toEqual(result);
  expect(req).toHaveBeenCalledTimes(4);
});

it('requires valid fields and at least one related issue for PRD, allows SIT without links',async()=>{
  const req=vi.spyOn(jira,'requestJira');
  for(const diff of [{time:'2026-02-31T23:00'},{time:''},{type:'unknown'},{sources:[]},{sources:['not an issue']},{description:''}]){
    await expect(createDeployment({...draft(),...diff},token)).rejects.toBeInstanceOf(jira.JiraError);
  }
  expect(req).not.toHaveBeenCalled();
  req.mockResolvedValueOnce(project).mockResolvedValueOnce({key:'TRM-39'});
  await createDeployment({...draft(), type:'SIT', sources:[]},token);
  expect(req.mock.calls[1][3]).not.toHaveProperty('update');
});

it('remembers uncertain writes and permits retry after a definitive Jira validation error',async()=>{
  const req=vi.spyOn(jira,'requestJira');
  const body={...draft(),type:'SIT',sources:[]};
  req.mockResolvedValueOnce(project).mockRejectedValueOnce(new jira.JiraError(400,'fields'));
  await expect(createDeployment(body,token)).rejects.toThrow('fields');
  req.mockResolvedValueOnce(project).mockRejectedValueOnce(new jira.JiraError(502,'dropped'));
  await expect(createDeployment(body,token)).rejects.toThrow('核對');
  await expect(createDeployment(body,token)).rejects.toThrow('核對');
  expect(req).toHaveBeenCalledTimes(4);
});

it('resumes incomplete relations on the same key and never adds a relation already present',async()=>{
  const req=vi.spyOn(jira,'requestJira');
  const link=(key:string)=>({type:{name:'Relates'},outwardIssue:{key}});
  req.mockResolvedValueOnce({fields:{issuelinks:[link('TRM-7')]}}).mockResolvedValueOnce({})
    .mockRejectedValueOnce(new jira.JiraError(403,'permissions'));
  const data={key:'TRM-38',sources:['TRM-7','TCG-8','TCG-8','TCG-9']};
  await expect(completeDeploymentLinks(data,token)).rejects.toThrow('permissions');
  req.mockResolvedValueOnce({fields:{issuelinks:[link('TRM-7'),link('TCG-8')]}}).mockResolvedValueOnce({});
  await completeDeploymentLinks(data,token);
  expect(req.mock.calls.filter(c=>c[2]==='PUT').map(c=>c[3])).toEqual(['TCG-8','TCG-9','TCG-9']
    .map(key=>({update:{issuelinks:[{add:{type:{name:'Relates'},outwardIssue:{key}}}]}})));
});

it('updates the summary, Taipei deployment time and description of the same TRM issue in one request',async()=>{
  const req=vi.spyOn(jira,'requestJira').mockResolvedValue({});
  await expect(updateDeployment({...draft(),key:'TCG-7'},token)).rejects.toThrow();
  await updateDeployment({...draft(),key:'TRM-38'},token);
  expect(req).toHaveBeenCalledTimes(1);
  expect(req.mock.calls[0][0].pathname).toMatch(/\/issue\/TRM-38$/);
  expect(req.mock.calls[0].slice(2)).toEqual(['PUT',{fields:{description:'* Execute on Farm1',summary:'PROD Farm1 Deployment - Release',
    customfield_10200:'2026-12-15T22:15:00.000+0800'}}]);
});

it('rejects invalid edits before sending any Jira update',async()=>{
  const req=vi.spyOn(jira,'requestJira');
  for (const diff of [{title:''},{title:'a'.repeat(256)},{time:''},{time:'2026-02-30T09:15'},{description:''}]) {
    await expect(updateDeployment({...draft(),key:'TRM-38',...diff},token)).rejects.toBeInstanceOf(jira.JiraError);
  }
  expect(req).not.toHaveBeenCalled();
});
