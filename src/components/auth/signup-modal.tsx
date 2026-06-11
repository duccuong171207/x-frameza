'use client';

import { Lock } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

/**
 * Appearance-only sign-up modal.
 *
 * X Frameza disables public registration by design — there is NO signup API,
 * no account creation, and no email verification. This modal exists purely to
 * explain that to visitors who click "Sign up".
 */
export function SignUpModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Lock className="h-6 w-6 text-primary" />
          </div>
          <DialogTitle className="text-center text-xl">Registration Restricted</DialogTitle>
          <DialogDescription className="text-center text-base leading-relaxed pt-2">
            X Frameza is a curated media-sharing platform.
            <br />
            <br />
            Public registration is currently disabled.
            <br />
            <br />
            Please contact the administrator if you need an account.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-center">
          <Button onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            I understand
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
