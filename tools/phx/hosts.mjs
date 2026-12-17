import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir=process.env.RUNNER_TEMP;
const relay='host.bastion.us-phoenix-1.oci.oraclecloud.com';
// Verified against the authenticated replacement VM boot record.
const key='AAAAC3NzaC1lZDI1NTE5AAAAIOPkNE7vnfGIiZsZbgFBAqe0SZPxpF9rp/+Qwwq1xoSp';
const digest=createHash('sha256').update(Buffer.from(key,'base64')).digest('base64').replace(/=+$/,'');
if(digest!=='THa6p1yDzc2AE4qYK7ATgFWnwbU9lTCHo7BlNA7C23Y') throw Error('Invalid VM host key');
const pattern=/(?:ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp256) [A-Za-z0-9+/]+=*/g;
const path=dir+'/phx-bastion-host';
const hosts=existsSync(path) ? readFileSync(path,'utf8').match(pattern)??[] : [];
if(!hosts.length) console.log('Using first contact for relay only. VM pin required');
writeFileSync(dir+'/known-phx',['10.84.1.58 ssh-ed25519 '+key,...hosts.map(k=>relay+' '+k)].join('\n')+'\n');
