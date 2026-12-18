interface TelegramLoginButtonProps {
  botUsername: string;
  authUrl: string;
}

/**
 * Telegram's widget script self-injects an iframe wherever this <script>
 * tag sits — there's no React component to render, just these data-*
 * attributes. No client JS of ours is involved.
 */
export function TelegramLoginButton({ botUsername, authUrl }: TelegramLoginButtonProps) {
  return (
    <script
      async
      src="https://telegram.org/js/telegram-widget.js?22"
      data-telegram-login={botUsername}
      data-size="large"
      data-radius="8"
      data-auth-url={authUrl}
      data-request-access="write"
    />
  );
}
