import {request,vm,compartment} from './oci.mjs';
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir=process.env.RUNNER_TEMP;
const base='/20160918/instanceConsoleHistories';
const histories=(await request(base+'?compartmentId='+compartment+'&instanceId='+vm)).data;
const capture=histories.find(x=>x.instanceId===vm && x.lifecycleState==='SUCCEEDED');
if(!capture) throw Error('No trusted boot capture');
const raw=(await request(base+'/'+capture.id+'/data?length=1000000')).data;
const block=raw.split('BEGIN SSH HOST KEY KEYS')[1]?.split('END SSH HOST KEY KEYS')[0]??'';
const relay='host.bastion.us-phoenix-1.oci.oraclecloud.com';
const pattern=/(?:ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp256) [A-Za-z0-9+/]+=*/g;
const keys=(block.match(pattern)??[]).map(k=>'10.84.1.188 '+k);
if(!keys.length && process.argv.includes('--scan')){
  const candidate=readFileSync(dir+'/phx-scan','utf8');
  for(const k of candidate.match(pattern)??[]){
    const fp=createHash('sha256').update(Buffer.from(k.split(' ')[1],'base64')).digest('base64').replace(/=+$/,'');
    if(raw.split('BEGIN SSH HOST KEY FINGERPRINTS')[1]?.split('END SSH HOST KEY FINGERPRINTS')[0]?.includes('SHA256:'+fp))keys.push('10.84.1.188 '+k);
  }
}
if(!keys.length)console.log('VM keys require fingerprint check');
const hosts=existsSync(dir+'/phx-bastion-host') ? readFileSync(dir+'/phx-bastion-host','utf8').match(pattern)??[] : [];
if(!hosts.length)console.log('Using first contact for relay only. VM pin required');
writeFileSync(dir+'/known-phx',[...keys,...hosts.map(k=>relay+' '+k)].join('\n')+'\n');
console.log('Verified relay keys available',hosts.length,'and VM keys',keys.length);
