import {request,vm,bastion,compartment} from './oci.mjs';
import {setTimeout as pause} from 'node:timers/promises';
import assert from 'node:assert/strict';

const base='/20160918/';
const read=async path=>(await request(base+path)).data;
const instance=await request(base+'instances/'+vm);
assert(instance.data.compartmentId===compartment && instance.data.lifecycleState==='RUNNING' && instance.data.shape==='VM.Standard.E2.1.Micro');
const [attachment]=await read('vnicAttachments?compartmentId='+compartment+'&instanceId='+vm);
const nic=await read('vnics/'+attachment.vnicId);
assert(!nic.publicIp && nic.privateIp==='10.84.1.188' && !nic.ipv6Addresses?.length);
const subnet=await read('subnets/'+nic.subnetId);
assert(subnet.compartmentId===compartment && subnet.prohibitPublicIpOnVnic && subnet.securityListIds.length===1);
const vcn=await read('vcns/'+subnet.vcnId);
assert(vcn.compartmentId===compartment && vcn.displayName==='pnw-angler-vcn');
const b=(await request('/20210331/bastions/'+bastion)).data;
assert(b.compartmentId===compartment && b.targetSubnetId===nic.subnetId && b.lifecycleState==='ACTIVE');
const route='routeTables/'+subnet.routeTableId;
const security='securityLists/'+subnet.securityListIds[0];
const rt=await request(base+route);
const sl=await request(base+security);
assert(rt.etag && sl.etag && instance.etag && rt.data.compartmentId===compartment && sl.data.compartmentId===compartment);
const [ssh]=sl.data.ingressSecurityRules;
const onlyPort=(rule,n)=>rule.protocol==='6' && rule.tcpOptions?.destinationPortRange?.min===n && rule.tcpOptions.destinationPortRange.max===n;
assert(sl.data.ingressSecurityRules.length===1 && ssh.source===b.privateEndpointIpAddress+'/32' && onlyPort(ssh,22));
const services=await read('services');
const osn=services.find(x=>x.cidrBlock==='all-phx-services-in-oracle-services-network');
assert(osn,'Phoenix Oracle Services Network unavailable');
const egress=sl.data.egressSecurityRules;
assert(egress.every(r=>r.destination===subnet.cidrBlock && onlyPort(r,22) || r.destination===osn.cidrBlock && onlyPort(r,443)));
const gateways=await read('serviceGateways?compartmentId='+compartment+'&vcnId='+vcn.id);
let gw=gateways.find(x=>x.lifecycleState!=='TERMINATED');
assert(rt.data.routeRules.every(r=>gw && r.networkEntityId===gw.id && r.destination===osn.cidrBlock));
if(!gw){
  gw=(await request(base+'serviceGateways','POST',{compartmentId:compartment,vcnId:vcn.id,displayName:'pnw-angler-oracle-services',services:[{serviceId:osn.id}]})).data;
}
for(let i=0;i<30 && gw.lifecycleState==='PROVISIONING';i++){
  await pause(5000);
  gw=await read('serviceGateways/'+gw.id);
}
assert(gw.lifecycleState==='AVAILABLE' && !gw.blockTraffic && gw.services.some(s=>s.serviceId===osn.id),'Gateway unavailable');
if(!rt.data.routeRules.length)await request(base+route,'PUT',{routeRules:[{networkEntityId:gw.id,destination:osn.cidrBlock,destinationType:'SERVICE_CIDR_BLOCK'}]},rt.etag);
if(!egress.some(r=>r.destination===osn.cidrBlock)){
  await request(base+security,'PUT',{egressSecurityRules:[...egress,{destination:osn.cidrBlock,destinationType:'SERVICE_CIDR_BLOCK',protocol:'6',tcpOptions:{destinationPortRange:{min:443,max:443}}}]},sl.etag);
}
console.log('Oracle services HTTPS route configured without public ingress');
const plugins=instance.data.agentConfig.pluginsConfig??[];
if(!plugins.some(p=>p.name==='Bastion' && p.desiredState==='ENABLED')){
  const pluginsConfig=[...plugins.filter(p=>p.name!=='Bastion'),{name:'Bastion',desiredState:'ENABLED'}];
  await request(base+'instances/'+vm,'PUT',{agentConfig:{pluginsConfig}},instance.etag);
}
for(let i=0;i<36;i++){
  const {data}=await request('/20180530/instanceagents/'+vm+'/plugins?compartmentId='+compartment);
  const status=data.find(p=>p.name==='Bastion')?.status;
  console.log('Bastion plugin',status??'pending');
  if(status==='RUNNING')process.exit(0);
  await pause(15000);
}
throw Error('Bastion plugin did not start');
