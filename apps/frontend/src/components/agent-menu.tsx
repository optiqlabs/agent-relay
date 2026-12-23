import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@agentrelay/ui';
import { Ellipsis } from 'lucide-react';
import { useRef } from 'react';
import type { AgentDialog } from '../enums/agent-dialog.enum';
import type { AgentMenuProps } from '../interfaces/agent-menu-props.interface';

/** The less common actions of an agent. */
export function AgentMenu({ name, items, onPick }: AgentMenuProps) {
  // The dialog opens once the menu is gone, so that they do not both hold the focus.
  const picked = useRef<AgentDialog>(undefined);

  function openPicked() {
    if (picked.current !== undefined) onPick(picked.current);
    picked.current = undefined;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={`More for ${name}`}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent onCloseAutoFocus={openPicked}>
        {items.map(({ label, opens }) => (
          <DropdownMenuItem key={opens} onSelect={() => (picked.current = opens)}>
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
