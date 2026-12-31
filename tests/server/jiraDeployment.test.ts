import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as jira from '../../src/server/jira.js';
import { checkDeploymentBuilds, completeDeploymentLinks, createDeployment, progressDeployment, updateDeployment } from '../../src/server/jiraDeployment.js';

const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ged-trm-'));
let temporary: string;
beforeEach(() => { temporary=dir(); vi.stubEnv('APPDATA',temporary); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); fs.rmSync(temporary,{recursive:true,force:true}); });
const draft = () => ({ id:randomUUID(), type:'PRD', title:'PROD Farm1 Deployment - Release', time:'2026-12-15T22:15',
  description:'* Execute on Farm1', qaSource:'', skipEmptyQaSource:true,
  sources:['https://jira.tc-gaming.co/jira/browse/TRM-7?x=1','trm-7','TCG-8'] });
const project = {issueTypes:[{id:'11',name:'PRD Release Ticket'},{id:'12',name:'SIT Release Ticket'}],components:[{id:'24',name:'GED.LGS'}]};
const token = 'fixture';

it('rereads only the TRM description on each check, ignoring client content and comments', async () => {
  const issue = (build: string) => ({fields:{description:'||SubSystem||PROD BUILD #||Remark #||\n|Deploy|'+build+'| |'}});
  const req = vi.spyOn(jira,'requestJira').mockResolvedValueOnce(issue(' ')).mockResolvedValueOnce(issue('57'))
    .mockResolvedValueOnce({comments:[{body:issue('12').fields.description}]})
    .mockResolvedValueOnce({key:'TRM-99', ...issue('12')})
    .mockRejectedValueOnce(new jira.JiraError(403,'權限不足'));
  const input = {key:'TRM-38', description:issue('22').fields.description};
  await expect(checkDeploymentBuilds(input,token)).resolves.toEqual({key:'TRM-38',checked:1,skipped:0,missing:['Deploy'],missingSections:['']});
  await expect(checkDeploymentBuilds(input,token)).resolves.toEqual({key:'TRM-38',checked:1,skipped:0,missing:[],missingSections:[]});
  await expect(checkDeploymentBuilds(input,token)).rejects.toMatchObject({status:422});
  await expect(checkDeploymentBuilds(input,token)).rejects.toMatchObject({status:409});
  await expect(checkDeploymentBuilds(input,token)).rejects.toMatchObject({status:403});
  await expect(checkDeploymentBuilds({key:'TCG-12'},token)).rejects.toMatchObject({status:400});
  expect(req).toHaveBeenCalledTimes(5);
  for (const [url,credential,method,body] of req.mock.calls) {
    expect(url.href).toBe(jira.jiraBase.href+'rest/api/2/issue/TRM-38?fields=description&expand=renderedFields');
    expect([credential,method ?? 'GET',body]).toEqual([token,'GET',undefined]);
  }
});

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
  for(const diff of [{time:'2026-02-31T23:00'},{time:''},{type:'unknown'},{sources:[]},{sources:['not an issue']},{description:''},
    {qaSource:'',skipEmptyQaSource:false},{qaSource:'not a Jira issue'},{qaSource:undefined}]){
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

describe('Step 3 deployment status', () => {
  const issue = (name: string) => ({fields:{status:{name}}});
  const ticket = {key:'TRM-38'};
  const open = issue('Open'), started = issue(' In   Progress ');
  const choices = {transitions:[
    {id:'11', name:'In Progress', to:{name:'Action Needed'}},
    {id:'74', name:'Start work', to:{name:'IN PROGRESS'}}
  ]};
  const mockJira = () => vi.spyOn(jira,'requestJira').mockRejectedValue(new Error('Unexpected request'));

  it('targets the direct destination, sends only its ID, then verifies the new status', async () => {
    const req = mockJira().mockResolvedValueOnce(open).mockResolvedValueOnce(choices)
      .mockResolvedValueOnce(open).mockResolvedValueOnce({}).mockResolvedValueOnce(started);
    expect(await progressDeployment({...ticket, sources:['TRM-7'], transition:'11'},token)).toEqual({...ticket,changed:true});
    const issuePath = '/jira/rest/api/2/issue/TRM-38';
    expect(req.mock.calls.map(([url])=>url.pathname+url.search)).toEqual([
      issuePath+'?fields=status', issuePath+'/transitions', issuePath+'?fields=status',
      issuePath+'/transitions', issuePath+'?fields=status'
    ]);
    expect(req.mock.calls.filter(c=>c[2]).map(c=>c.slice(1))).toEqual([[token,'POST',{transition:{id:'74'}}]]);
  });

  it('selects Started by its Chinese destination, verifies the result and skips a retry', async () => {
    const available = {transitions:[
      {id:'21', name:'Cancelled', to:{id:'6', name:'已关闭'}},
      {id:'11', name:'Started', to:{id:'3', name:'处理中'}}
    ]};
    const req = mockJira().mockResolvedValueOnce(issue('开放')).mockResolvedValueOnce(available)
      .mockResolvedValueOnce(issue('开放')).mockResolvedValueOnce({}).mockResolvedValueOnce(issue('处理中'))
      .mockResolvedValueOnce(issue('处理中'));
    expect(await progressDeployment(ticket,token)).toEqual({...ticket,changed:true});
    expect(await progressDeployment(ticket,token)).toEqual({...ticket,changed:false});
    expect(req.mock.calls.filter(c=>c[2]==='POST').map(c=>c[3])).toEqual([{transition:{id:'11'}}]);
  });

  it.each(['處理中','进行中','進行中'])('skips a ticket already in %s', async name => {
    const req = mockJira().mockResolvedValueOnce(issue(name));
    expect(await progressDeployment(ticket,token)).toEqual({...ticket,changed:false});
    expect(req).toHaveBeenCalledTimes(1);
  });

  it('rejects a Started action to a different status in the same category', async () => {
    const req = mockJira().mockResolvedValueOnce(issue('开放')).mockResolvedValueOnce({transitions:[
      {id:'11', name:'Started', to:{name:'等待审核', statusCategory:{key:'indeterminate'}}}
    ]}).mockResolvedValueOnce(issue('开放'));
    await expect(progressDeployment(ticket,token)).rejects.toThrow(/开放.*IN PROGRESS/);
    expect(req.mock.calls.some(c=>c[2]==='POST')).toBe(false);
  });

  it('rejects non-TRM keys and skips issues already in progress', async () => {
    const req = mockJira().mockResolvedValueOnce(started);
    for (const key of ['', 'TCG-42', 'TRM-0']) {
      await expect(progressDeployment({key},token)).rejects.toMatchObject({status:400});
    }
    expect(req).not.toHaveBeenCalled();
    expect(await progressDeployment(ticket,token)).toEqual({...ticket,changed:false});
    expect(req).toHaveBeenCalledTimes(1);
  });

  it('never tries intermediate steps or treats closed deployment tickets as complete', async () => {
    const closed = issue('Closed');
    const req = mockJira().mockResolvedValueOnce(closed)
      .mockResolvedValueOnce({transitions:[choices.transitions[0]]}).mockResolvedValueOnce(closed);
    await expect(progressDeployment(ticket,token)).rejects.toThrow(/CLOSED.*IN PROGRESS/);
    expect(req.mock.calls.every(c=>!c[2])).toBe(true);
  });

  it('rechecks status before posting and avoids stale transitions', async () => {
    const req = mockJira().mockResolvedValueOnce(open).mockResolvedValueOnce(choices).mockResolvedValueOnce(started)
      .mockResolvedValueOnce(open).mockResolvedValueOnce(choices).mockResolvedValueOnce(issue('Waiting'));
    expect((await progressDeployment(ticket,token)).changed).toBe(false);
    await expect(progressDeployment(ticket,token)).rejects.toThrow(/WAITING/);
    expect(req.mock.calls.every(c=>!c[2])).toBe(true);
  });

  it('reports an unverified transition even if Jira accepted the request', async () => {
    mockJira().mockResolvedValueOnce(open).mockResolvedValueOnce(choices).mockResolvedValueOnce(open)
      .mockResolvedValueOnce({}).mockResolvedValueOnce(issue('Waiting'));
    await expect(progressDeployment(ticket,token)).rejects.toThrow(/轉換後的狀態為 WAITING/);
  });

  it('recovers a lost response and serializes duplicate requests without another POST', async () => {
    const req = mockJira().mockResolvedValueOnce(open).mockResolvedValueOnce(choices).mockResolvedValueOnce(open)
      .mockRejectedValueOnce(new jira.JiraError(502,'dropped')).mockResolvedValueOnce(started).mockResolvedValueOnce(started);
    const results = await Promise.all([progressDeployment(ticket,token),progressDeployment(ticket,token)]);
    expect(results.map(r=>r.changed)).toEqual([true,false]);
    expect(req.mock.calls.filter(c=>c[2]==='POST')).toHaveLength(1);
  });
});

describe('QA ReleaseTRM source status before creation', () => {
  const issue = (state: string) => ({fields:{status:{name:state}}});
  const withSource = () => ({...draft(),type:'SIT',sources:[],qaSource:'https://jira.tc-gaming.co/jira/browse/TRM-12',skipEmptyQaSource:false});

  it.each(['Closed','Action Needed'])('creates without touching a QA source already in %s',async state=>{
    const req=vi.spyOn(jira,'requestJira').mockResolvedValueOnce(project).mockResolvedValueOnce(issue(state))
      .mockResolvedValueOnce({key:'TRM-91'});
    const result=await createDeployment(withSource(),token);
    expect(result.key).toBe('TRM-91');
    expect(req.mock.calls.map(c=>[c[0].pathname,c[2] || 'GET'])).toEqual([
      ['/jira/rest/api/2/project/TRM','GET'],['/jira/rest/api/2/issue/TRM-12','GET'],['/jira/rest/api/2/issue','POST']]);
    expect(req.mock.calls[1][0].search).toBe('?fields=status');
  });

  it.each(['OPEN','IN PROGRESS','Waiting'])('moves %s directly by destination and verifies the source before creation',async state=>{
    const transitions={transitions:[
      {id:'17',name:'ACTION NEEDED',to:{name:'IN PROGRESS'}},{id:'63',name:'Escalate',to:{name:'Action Needed'}}]};
    const req=vi.spyOn(jira,'requestJira').mockResolvedValueOnce(project).mockResolvedValueOnce(issue(state))
      .mockResolvedValueOnce(transitions).mockResolvedValueOnce(issue(state)).mockResolvedValueOnce({})
      .mockResolvedValueOnce(issue('ACTION NEEDED')).mockResolvedValueOnce({key:'TRM-91'});
    const body=withSource();
    await createDeployment(body,token);
    expect(req.mock.calls[4][0].pathname).toBe('/jira/rest/api/2/issue/TRM-12/transitions');
    expect(req.mock.calls[4].slice(1)).toEqual([token,'POST',{transition:{id:'63'}}]);
    expect(req.mock.calls[5][0].search).toBe('?fields=status');
    expect(req.mock.calls[6][0].pathname).toBe('/jira/rest/api/2/issue');
    await createDeployment(body,token);
    expect(req).toHaveBeenCalledTimes(7);
  });

  it('stops without intermediate transitions, then allows retry of the same draft',async()=>{
    const req=vi.spyOn(jira,'requestJira').mockResolvedValueOnce(project).mockResolvedValueOnce(issue('OPEN'))
      .mockResolvedValueOnce({transitions:[{id:'17',to:{name:'IN PROGRESS'}}]}).mockResolvedValueOnce(issue('OPEN'));
    const body=withSource();
    await expect(createDeployment(body,token)).rejects.toThrow(/TRM-12.*OPEN.*沒有直接到 ACTION NEEDED/);
    expect(req.mock.calls.every(c=>!c[2] || c[2]==='GET')).toBe(true);
    req.mockResolvedValueOnce(project).mockResolvedValueOnce(issue('CLOSED')).mockResolvedValueOnce({key:'TRM-91'});
    expect((await createDeployment(body,token)).key).toBe('TRM-91');
  });

  it('stops creation if the transition did not reach the required state',async()=>{
    const req=vi.spyOn(jira,'requestJira').mockResolvedValueOnce(project).mockResolvedValueOnce(issue('OPEN'))
      .mockResolvedValueOnce({transitions:[{id:'63',to:{name:'ACTION NEEDED'}}]}).mockResolvedValueOnce(issue('OPEN'))
      .mockResolvedValueOnce({}).mockResolvedValueOnce(issue('OPEN'));
    await expect(createDeployment(withSource(),token)).rejects.toThrow(/TRM-12.*轉換後的狀態為 OPEN/);
    expect(req.mock.calls.some(c=>c[2]==='POST' && c[0].pathname.endsWith('/issue'))).toBe(false);
  });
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

it('adds only missing Relates links to the updated issue, including after a repeated submission',async()=>{
  const existing = [
    {type:{name:'Relates'},inwardIssue:{key:'TRM-7'}},
    {type:{name:'Relates'},outwardIssue:{key:'TCG-8'}},
    {type:{name:'Relates'},outwardIssue:{key:'TCG-99'}}
  ];
  const req=vi.spyOn(jira,'requestJira')
    .mockResolvedValueOnce({fields:{issuelinks:existing}}).mockResolvedValueOnce({})
    .mockResolvedValueOnce({fields:{issuelinks:[...existing,{type:{name:'Relates'},outwardIssue:{key:'TCG-42'}}]}});
  const links={key:'TRM-38',sources:[...draft().sources,'tcg-42','TCG-42']};
  await completeDeploymentLinks(links,token);
  await completeDeploymentLinks(links,token);
  expect(req.mock.calls.map(([url,,method])=>[method || 'GET',url.pathname.split('/').pop(),url.search])).toEqual([
    ['GET','TRM-38','?fields=issuelinks'],['PUT','TRM-38',''],['GET','TRM-38','?fields=issuelinks']
  ]);
  expect(req.mock.calls[1][3]).toEqual({update:{issuelinks:[{add:{type:{name:'Relates'},outwardIssue:{key:'TCG-42'}}}]}});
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
