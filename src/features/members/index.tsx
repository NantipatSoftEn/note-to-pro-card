import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { useSession } from '@/features/account/session'
import { PageHeader } from '@/features/cards/components/page-header'
import {
  addMember,
  fetchMembers,
  type Member,
  removeMember,
  toMemberEmail,
} from './members-api'

const MEMBERS_KEY = ['members']

function AddMemberForm({ members }: { members: Member[] }) {
  const [text, setText] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const add = useMutation({
    mutationFn: addMember,
    onSuccess: (_, email) => {
      setText('')
      toast.success(`เพิ่ม ${email} แล้ว`)
      return queryClient.invalidateQueries({ queryKey: MEMBERS_KEY })
    },
    onError: () => setProblem('เพิ่มอีเมลไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })

  return (
    <form
      noValidate
      className='max-w-xl space-y-2'
      onSubmit={(event) => {
        event.preventDefault()
        const email = toMemberEmail(text)
        if (!email) return setProblem('ใส่อีเมลให้ถูกต้อง เช่น name@gmail.com')
        if (members.some((member) => member.email === email))
          return setProblem('อีเมลนี้อยู่ในรายชื่อแล้ว')
        setProblem(null)
        add.mutate(email)
      }}
    >
      <Label htmlFor='member-email'>อีเมล Google ของคนที่จะให้เข้าใช้</Label>
      <div className='flex gap-2'>
        <Input
          id='member-email'
          type='email'
          autoComplete='off'
          placeholder='name@gmail.com'
          value={text}
          aria-invalid={problem !== null}
          aria-describedby={problem ? 'member-email-problem' : undefined}
          onChange={(event) => {
            setText(event.target.value)
            setProblem(null)
          }}
        />
        <Button type='submit' disabled={add.isPending}>
          {add.isPending ? 'กำลังเพิ่ม' : 'เพิ่มอีเมล'}
        </Button>
      </div>
      {problem && (
        <p
          id='member-email-problem'
          role='alert'
          className='text-sm text-destructive'
        >
          {problem}
        </p>
      )}
    </form>
  )
}

function MemberTable({ members }: { members: Member[] }) {
  const [leaving, setLeaving] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: removeMember,
    onSuccess: (_, email) => {
      toast.success(`ลบ ${email} แล้ว`)
      return queryClient.invalidateQueries({ queryKey: MEMBERS_KEY })
    },
    onError: () => toast.error('ลบอีเมลไม่สำเร็จ ลองใหม่อีกครั้ง'),
    onSettled: () => setLeaving(null),
  })

  return (
    <>
      <div className='overflow-hidden rounded-md border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>อีเมล</TableHead>
              <TableHead>วันที่เพิ่ม</TableHead>
              <TableHead className='w-12'>
                <span className='sr-only'>ลบ</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => (
              <TableRow key={member.email}>
                <TableCell className='font-medium wrap-anywhere whitespace-normal'>
                  {member.email}{' '}
                  {member.is_owner && (
                    <Badge variant='secondary'>เจ้าของเว็บ</Badge>
                  )}
                </TableCell>
                <TableCell className='text-muted-foreground'>
                  {new Date(member.added_at).toLocaleDateString('th-TH', {
                    dateStyle: 'medium',
                  })}
                </TableCell>
                <TableCell>
                  {!member.is_owner && (
                    <Button
                      size='icon'
                      variant='ghost'
                      aria-label={`ลบ ${member.email}`}
                      onClick={() => setLeaving(member.email)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => !open && setLeaving(null)}
        title='ลบอีเมลนี้?'
        desc={`${leaving} จะเข้าเว็บไม่ได้อีก โน้ตและเด็คของเขายังเก็บไว้ ถ้าเพิ่มอีเมลกลับมาจะใช้ต่อได้`}
        cancelBtnText='ยกเลิก'
        confirmText='ลบอีเมล'
        destructive
        isLoading={remove.isPending}
        handleConfirm={() => leaving && remove.mutate(leaving)}
      />
    </>
  )
}

export function Members() {
  const isOwner = useSession((state) => state.isOwner)
  const members = useQuery({
    queryKey: MEMBERS_KEY,
    queryFn: fetchMembers,
    enabled: isOwner,
  })

  return (
    <>
      <PageHeader />
      <Main className='space-y-6'>
        <div className='space-y-1'>
          <h1 className='text-2xl font-bold tracking-tight'>สมาชิก</h1>
          <p className='text-muted-foreground'>
            {isOwner
              ? 'เฉพาะอีเมลในตารางนี้ที่เข้าสู่ระบบด้วย Google แล้วใช้เว็บได้'
              : 'หน้านี้เปิดได้เฉพาะเจ้าของเว็บ'}
          </p>
        </div>
        {isOwner && members.isPending && (
          <p role='status' className='text-sm text-muted-foreground'>
            กำลังโหลดรายชื่อ
          </p>
        )}
        {isOwner && members.isError && (
          <div role='alert' className='flex items-center gap-3 text-sm'>
            โหลดรายชื่อไม่สำเร็จ
            <Button
              size='sm'
              variant='outline'
              onClick={() => void members.refetch()}
            >
              ลองใหม่
            </Button>
          </div>
        )}
        {isOwner && members.data && (
          <>
            <AddMemberForm members={members.data} />
            <MemberTable members={members.data} />
          </>
        )}
      </Main>
    </>
  )
}
