import {begin,prepare,s} from './field.js';
import {plaza,engine,stealth,orders,convoy,titan,ascent,tower,flight,close} from './stages.js?v=eng06';
await prepare();
const preview=new URLSearchParams(location.search).get('preview');
s.bossOnly=preview==='titan';
s.excerpt=preview==='battle'||s.bossOnly;
const chapters=[plaza,engine,stealth,orders,convoy,titan,ascent,tower,flight,close];
await begin(s.bossOnly?[{...titan,setup:convoy.setup,shared:false}]:s.excerpt?[convoy,titan]:chapters);
