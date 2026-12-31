import { afterEach, describe, expect, it, vi } from 'vitest';
import { triggerFolderUat } from '../../src/server/jenkins.js';

const input = {
  base:'https://uat.example.test/jenkins/job/', job:'Central-Upload/RGS BO Upload;Central/RGS BO Deployment',
  sitJob:'SIT-RGS-BO Deployment', buildNumber:'54', simulate:'live' as const
};
const credential = {user:'qa',token:'fixture-only'};
const fetchMock = vi.fn<typeof fetch>();
const queued = (id: number) => new Response(null,{status:201,headers:{Location:'/jenkins/queue/item/'+id+'/'}});
const executable = (number:number) => Response.json({executable:{number}});
const complete = (number:number,result='SUCCESS') => Response.json({number,result,building:false,previousBuild:null});
const posts = () => fetchMock.mock.calls.filter(([,init])=>init?.method==='POST');

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('folder UAT safety', () => {
  it('waits for the assigned number and a successful Upload before sending Deployment',async()=>{
    vi.useFakeTimers();
    vi.stubGlobal('fetch',fetchMock);
    fetchMock.mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(queued(7))
      .mockResolvedValueOnce(Response.json({executable:null})).mockResolvedValueOnce(executable(12))
      .mockResolvedValueOnce(Response.json({number:12,result:null,building:true}))
      .mockResolvedValueOnce(Response.json({number:12,result:'SUCCESS',building:false}))
      .mockResolvedValueOnce(Response.json({builds:[{number:12},{number:8}]}))
      .mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(queued(8))
      .mockResolvedValueOnce(executable(3)).mockResolvedValueOnce(complete(3));
    const pending = triggerFolderUat(input,credential);
    await vi.advanceTimersByTimeAsync(2000);
    expect(posts()).toHaveLength(1);
    expect(String(fetchMock.mock.lastCall?.[0])).toContain('/job/Central-Upload/job/RGS%20BO%20Upload/12/api/json');
    await vi.advanceTimersByTimeAsync(2000);
    expect(await pending).toMatchObject({ok:true,newBuild:12,rollback:8,deploymentNumber:3});
    expect(posts()).toHaveLength(2);
    expect(String(fetchMock.mock.calls[0][0])).toBe('https://uat.example.test/jenkins/crumbIssuer/api/json');
    expect(fetchMock.mock.calls.every(([url])=>String(url).startsWith(input.base.replace(/job\/$/,'')))).toBe(true);
  });

  it.each(['cancelled','missing queue','off-site','failure','mismatch','access denied','timeout'])('stops before Deployment on %s',async mode=>{
    vi.stubGlobal('fetch',fetchMock);
    fetchMock.mockResolvedValueOnce(Response.json({}));
    if (mode==='off-site') fetchMock.mockResolvedValueOnce(new Response(null,{status:201,headers:{Location:'https://other.test/queue/item/2/'}}));
    else if (mode==='missing queue') fetchMock.mockResolvedValueOnce(new Response(null,{status:201}));
    else if (mode==='access denied') fetchMock.mockResolvedValueOnce(new Response(null,{status:403}));
    else {
      fetchMock.mockResolvedValueOnce(queued(7));
      if (mode==='cancelled') fetchMock.mockResolvedValueOnce(Response.json({cancelled:true}));
      else if (mode==='timeout') {
        vi.useFakeTimers();
        fetchMock.mockImplementation(async()=>Response.json({executable:null}));
      } else fetchMock.mockResolvedValueOnce(executable(12)).mockResolvedValueOnce(
        mode==='failure' ? complete(12,'FAILURE') : Response.json({number:12,queueId:70,result:'SUCCESS'}));
    }
    const pending = triggerFolderUat(input,credential);
    if (mode==='timeout') await vi.advanceTimersByTimeAsync(600_000);
    const r = await pending;
    expect(r.ok).toBe(false);
    expect(r.msg).toContain('Upload');
    expect(r.newBuild).toBeUndefined();
    expect(posts()).toHaveLength(1);
    expect(fetchMock.mock.calls.every(([url])=>String(url).startsWith('https://uat.example.test/'))).toBe(true);
  });

  it('reports the successful upload if Deployment fails, without returning a complete version',async()=>{
    vi.stubGlobal('fetch',fetchMock);
    fetchMock.mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(queued(7))
      .mockResolvedValueOnce(executable(12)).mockResolvedValueOnce(complete(12))
      .mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(queued(8))
      .mockResolvedValueOnce(executable(3)).mockResolvedValueOnce(complete(3,'ABORTED'));
    const r = await triggerFolderUat(input,credential);
    expect(r).toMatchObject({ok:false,msg:expect.stringMatching(/Upload #12.*Deployment.*#3.*ABORTED/)});
    expect(r.newBuild).toBeUndefined();
    expect(posts()).toHaveLength(2);
  });

  it('blocks malformed paths, missing parameters, missing credentials and disabled live mode before any call',async()=>{
    vi.stubGlobal('fetch',fetchMock);
    for (const invalid of [{job:'A/B;C/'},{job:'A/B;../C'},{job:'A/B;https://other.test/job/X'},{sitJob:' '},{buildNumber:''}]) {
      expect((await triggerFolderUat({...input,...invalid},credential)).status).toBe(400);
    }
    expect((await triggerFolderUat(input)).status).toBe(401);
    vi.stubEnv('GED_JENKINS_LIVE','0');
    expect((await triggerFolderUat(input,credential)).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
