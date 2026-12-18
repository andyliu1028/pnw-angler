import {createPrivateKey,createPublicKey,createHash,sign} from 'node:crypto';
const {PEM,FP,TEN,USER_ID}=process.env;
export const compartment='ocid1.compartment.oc1..aaaaaaaanav54zjgjg5iogolnofvfavoxwpbngdbji6zqp6xq2gybbpbpcbq';
export const vm='ocid1.instance.oc1.phx.anyhqljtphviovacaxitlfcasev7plvo4bwcyq4kg3icnslhvldxxsbutsha';
export const bastion='ocid1.bastion.oc1.phx.amaaaaaaphviovaam57eaprwbngbw3dm4ulbhreyzlbplqotqwdzi3t6xqja';
function check(ok,label){if(!ok){console.error(label);process.exit(1)}}
let key;
try { key=createPrivateKey(PEM.trim()) } catch { check(false,'Cannot parse signing PEM') }
const der=createPublicKey(key).export({type:'spki',format:'der'});
check(createHash('md5').update(der).digest('hex')===FP.replaceAll(':','').toLowerCase(),'Fingerprint mismatch');
export async function request(path, method='GET', payload, etag) {
  const service = path.startsWith('/20210331/') ? 'bastion' : 'iaas';
  const host = service+'.us-phoenix-1'+(path.startsWith('/20160918/')?'':'.oci')+'.oraclecloud.com';
  const date = new Date().toUTCString();
  const body = payload === undefined ? undefined : JSON.stringify(payload);
  const headers = {host,date};
  if (body !== undefined) {
    headers['content-type']='application/json';
    headers['content-length']=String(Buffer.byteLength(body));
    headers['x-content-sha256']=createHash('sha256').update(body).digest('base64');
  }
  if (etag) headers['if-match']=etag;
  const names = Object.keys(headers);
  const msg = ['(request-target): '+method.toLowerCase()+' '+path,...names.map(n=>n+': '+headers[n])].join('\n');
  const sig=sign('RSA-SHA256',Buffer.from(msg),key).toString('base64');
  headers.authorization='Signature version="1",keyId="'+TEN+'/'+USER_ID+'/'+FP+'",algorithm="rsa-sha256",headers="(request-target) '+names.join(' ')+'",signature="'+sig+'"';
  const response = await fetch('https://'+host+path,{method,body,headers,redirect:'error',signal:AbortSignal.timeout(20000)});
  const text=await response.text();
  const data=path.includes('/data?') && response.ok ? text : text ? JSON.parse(text) : null;
  if (!response.ok && response.status===400 && path.startsWith("/20160918/")) console.error("Validation:",String(data?.message).replace(/[A-Za-z0-9+_=-]{20,}/g,"[redacted]").replace(/[^A-Za-z0-9 .,()-]/g," ").slice(0,220));
  if (!response.ok) throw Object.assign(Error([service,method,path.split('/')[2],response.status,String(data?.code).replace(/\W/g,'')].join(' ')),{status:response.status});
  return {data,etag:response.headers.get('etag')};
}
