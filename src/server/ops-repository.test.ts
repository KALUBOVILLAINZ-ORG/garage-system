import assert from 'node:assert/strict';import test from 'node:test';
import { MemoryOpsRepository, validateOpsPatch } from './ops-repository.ts';
import { notificationFor } from '../lib/notifications.ts';import { seedBookings } from '../lib/bookings.ts';
test('ops memory put/get + outbox dedupe',async()=>{const repo=new MemoryOpsRepository();const ops=await repo.get();assert.ok(ops.inventory.parts.length>0);await repo.put({jobCards:{}});const m=notificationFor(seedBookings('2026-12-23','2026-12-24')[0],'status-change');await repo.enqueue(m);assert.equal((await repo.enqueue(m)).length,1);});
test('ops patch validation denies bad payloads',()=>{assert.throws(()=>validateOpsPatch(null));assert.throws(()=>validateOpsPatch({}));assert.throws(()=>validateOpsPatch({settings:{name:'x'}}));assert.throws(()=>validateOpsPatch({inventory:{parts:[]}}));});
