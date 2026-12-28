<?php

/* Beispiel-Chats für die Aufnahme (c1, c5, c8, c9) in der LOKALEN Datenbank — nur fiktive Personen.
   Aus dem Hub-Verzeichnis:
     php -d memory_limit=1G artisan tinker <Pfad>/seed-local.php            anlegen
     SEED=weg php -d memory_limit=1G artisan tinker <Pfad>/seed-local.php   Heimat-Institut zurück auf „alle“
   Braucht den Testnutzer claude-dev@example.com und die Beispielpersonen store-demo-…@example.com.     */

use App\Models\Chat\ChatMessage;
use App\Models\Chat\ChatRoom;
use App\Models\User;
use App\Services\Chat\ChatMessageService;
use App\Services\Chat\ChatRoomService;

(function () {
    if (! app()->environment('local')) {
        exit("Nur lokal.\n");
    }
    $bielefeld = 'urLYs9iAs3RUBrYaDZY9ew';
    $me = User::where('email', 'claude-dev@example.com')->firstOrFail();
    [$lena, $sarah, $mira] = array_map(fn ($n) => User::where('email', "store-demo-$n@example.com")->firstOrFail(), ['lena', 'sarah', 'mira']);
    $rooms = app(ChatRoomService::class);
    $home = function (?string $mine, ?string $others) use ($me, $lena, $sarah, $mira, $rooms) {
        User::whereKey($me->id)->toBase()->update(['home_branch_id' => $mine]);
        User::whereKey([$lena->id, $sarah->id, $mira->id])->toBase()->update(['home_branch_id' => $others]);
        $rooms->syncStandardRooms(true);
    };
    if (getenv('SEED') === 'weg') {
        $home('all', null);
        echo "Heimat-Institut zurückgesetzt.\n";

        return;
    }

    // Keine Pushes, keine Worker-Aufträge
    Illuminate\Support\Facades\Queue::fake();
    $home($bielefeld, $bielefeld);
    $chat = app(ChatMessageService::class);
    $team = ChatRoom::where('system_key', ChatRoom::teamKey($bielefeld))->firstOrFail();
    $news = ChatRoom::where('system_key', ChatRoom::KEY_ANNOUNCE_GLOBAL)->firstOrFail();
    if ($team->messages()->exists() || $news->messages()->exists()) {
        echo "Beispiele sind schon da — nur das Heimat-Institut gesetzt.\n";

        return;
    }
    $at = fn (ChatMessage $m, string $time) => ChatMessage::whereKey($m->id)->toBase()->update(['created_at' => now()->setTimeFromTimeString($time)]);

    $at($chat->send($lena, $team, ['body' => 'Guten Morgen! Der Raumplan für Januar hängt im Büro.']), '08:02');
    $card = $chat->send($mira, $team, ['type' => 'object', 'body' => 'Kann jemand heute noch mit ihr telefonieren? Sie fragt wegen der Rate.', 'meta' => ['object' => ['type' => 'client', 'id' => 'beispiel', 'title' => 'Anna Musterfrau', 'subtitle' => 'BI000123 · Bielefeld']]]);
    $meta = $card->meta;
    $meta['object'] = array_merge($meta['object'], [
        'initials' => 'AM', 'as_of' => now()->setTime(9, 14)->toIso8601String(),
        'facts' => [['label' => 'Telefon', 'value' => '0151 23456789'], ['label' => 'Nächster Termin', 'value' => 'Mo 11.01. · 14:30'], ['label' => 'Vertrag', 'value' => 'BI003412 · Aktiv'], ['label' => 'Letzter Besuch', 'value' => 'vor 3 Wochen']],
        'status' => ['label' => 'Aktiv', 'tone' => 'ok'],
    ]);
    $card->update(['meta' => $meta]);
    $at($card, '09:14');
    $at($chat->send($me, $team, ['body' => 'Mach ich nach 15 Uhr.', 'reply_to_id' => $card->id]), '09:16');
    $poll = $chat->send($sarah, $team, ['type' => 'poll', 'poll' => ['question' => 'Wer kann Samstag 16.01. einspringen?', 'options' => ['Vormittag 9–14', 'Nachmittag 14–18', 'Kann nicht']]]);
    $at($poll, '09:31');
    $p = App\Models\Chat\ChatPoll::where('chat_message_id', $poll->id)->firstOrFail();
    $chat->vote($lena, $p, ['o1']);
    $chat->vote($mira, $p->fresh(), ['o2']);
    $at($chat->send($mira, $team, ['body' => 'Danke fürs Organisieren!']), '09:40');

    // Ankündigung einer anderen Person: das Recht nur für diesen einen Beitrag
    $lena->givePermissionTo('post_chat_announcements');
    try {
        $post = $chat->send($lena->fresh(), $news, ['body' => "Neue Öffnungszeiten ab Februar\n\nAb dem 1. Februar öffnen alle Institute samstags bereits um 9:00 Uhr. Die Dienstpläne in askDANTE sind angepasst, bitte prüft eure Schichten bis Freitag.", 'requires_ack' => true]);
    } finally {
        $lena->fresh()->revokePermissionTo('post_chat_announcements');
    }
    $at($post, '10:05');
    foreach ([$sarah, $mira] as $u) {
        $chat->react($u, $post->fresh(), '👍');
    }
    echo "Beispiel-Chats angelegt.\n";
})();
