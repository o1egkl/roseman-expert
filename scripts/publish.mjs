// Run from the unzipped project with Node 24 and GitHub CLI.
// Uses the local gh session. No passwords or tokens are read by this script.
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const owner='o1egkl', name='roseman-expert', repo=owner+'/'+name
const base='repos/'+repo
const files=['.gitignore','.github/workflows/pages.yml','README.md','package.json','package-lock.json','app/page.tsx','app/globals.css','lib/search.ts','lib/assist.ts','scripts/verify-rose.mjs','scripts/build-portable.mjs','scripts/verify-dist.mjs','scripts/sw.js','scripts/publish.mjs','public/favicon.svg','public/station.svg','public/icon-192.png.base64','public/icon-512.png.base64','Publish-Windows.cmd']
const tree=files.map(path=>({path,mode:'100644',type:'blob',content:readFileSync(path,'utf8')}))
if(process.argv.includes('--check')){
 assert(tree.length===new Set(files).size && tree.every(x=>x.content.length))
 assert(!tree.some(x=>x.path.includes('Base.json')||x.path.endsWith('rose.json')||x.path.includes('.env')))
 console.log('Validated source list. No GitHub calls.');process.exit(0)
}
const run=(args,opts={})=>spawnSync('gh',args,{encoding:'utf8',maxBuffer:8e6,...opts})
if(run(['--version']).status!==0)throw Error('Install GitHub CLI from https://cli.github.com/ and reopen the terminal.')
if(run(['auth','status','--hostname','github.com']).status!==0){
 const login=run(['auth','login','--hostname','github.com','--web','--git-protocol','https','--scopes','workflow'],{stdio:'inherit'})
 if(login.status!==0)throw Error('GitHub sign-in not completed')
}
function api(route,method='GET',body,missing=false){
 const r=run(['api','--hostname','github.com',route,'--method',method,...(body?['--input','-']:[])],{input:body?JSON.stringify(body):undefined})
 if(r.status!==0){
  if(missing&&/HTTP 404/.test(r.stderr))return null
  throw Error(r.stderr||'GitHub API error')
 }
 return r.stdout.trim()?JSON.parse(r.stdout):{}
}
const user=api('user')
assert.equal(user.login.toLowerCase(),owner,'Switch gh to the o1egkl account.')
let info=api(base,'GET',undefined,true)
if(!info){
 console.log('Creating private repository '+repo)
 info=api('user/repos','POST',{name,private:true,auto_init:true,description:'Roseman Web — local reference search, RU / HE'})
}
assert(info.private&&info.full_name.toLowerCase()===repo,'Only the expected private repository is supported.')
assert.equal(info.default_branch,'main','Select main as the repository default branch first.')
let head
for(let t=0;t<6&&!head;t++){
 head=api(base+'/git/ref/heads/main','GET',undefined,true)
 if(!head)await sleep(1500)
}
if(!head)throw Error('Initialize the repository with a README on main, then run again.')
const sha=head.object.sha
const old=api(base+'/git/trees/'+sha+'?recursive=1')
const existing=old.tree.filter(x=>x.type==='blob')
if(old.truncated||existing.some(x=>x.path!=='README.md'))throw Error('This repository already contains files. Stopped before changing them.')
if(existing.length){
 const original=api(base+'/git/blobs/'+existing[0].sha)
 const readme=Buffer.from(original.content,'base64').toString('utf8')
 if(readme.trim()&&!/^# roseman-expert\s*$/i.test(readme.trim()))tree.find(x=>x.path==='README.md').content+='\n\n'+readme
}
const next=api(base+'/git/trees','POST',{base_tree:old.sha,tree})
const commit=api(base+'/git/commits','POST',{message:'Publish Roseman Web with client-only import and offline support',tree:next.sha,parents:[sha]})
let pages=false
try{
 const current=api(base+'/pages','GET',undefined,true)
 if(!current||current.build_type!=='workflow')api(base+'/pages',current?'PUT':'POST',{build_type:'workflow'})
 pages=true
}catch(error){console.warn('Pages setup failed. Repository stays private.',error.message)}
try{api(base+'/git/refs/heads/main','PATCH',{sha:commit.sha,force:false})}
catch(e){console.error('If GitHub rejects workflow changes, run gh auth refresh -h github.com -s workflow and retry.');throw e}
assert.equal(api(base+'/git/ref/heads/main').object.sha,commit.sha)
console.log('Uploaded and verified: https://github.com/'+repo)
console.log('Check the deployment: https://github.com/'+repo+'/actions')
if(!pages)console.warn('Enable GitHub Actions as the Pages source if your plan supports private repositories. Then run Publish Roseman Expert manually.')
