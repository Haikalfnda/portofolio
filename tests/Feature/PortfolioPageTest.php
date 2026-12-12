<?php

namespace Tests\Feature;

use Tests\TestCase;

class PortfolioPageTest extends TestCase
{
    public function test_home_renders_owner_and_every_project(): void
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee(config('portfolio.owner.name'));
        $response->assertSee('mailto:'.config('portfolio.contact.email'), false);

        foreach (config('portfolio.projects') as $project) {
            $response->assertSee($project['title']);
        }
    }

    public function test_page_text_has_no_em_dash(): void
    {
        $this->get('/')->assertDontSee('—', false);
    }

    public function test_missing_screenshots_are_sent_as_null(): void
    {
        config(['portfolio.projects' => [[
            'title' => 'Uji',
            'year' => '2026',
            'stack' => 'PHP',
            'description' => 'Deskripsi.',
            'image' => 'images/projects/tidak-ada.jpg',
        ]]]);

        $this->get('/')
            ->assertOk()
            ->assertSee('"image":null', false);
    }

    public function test_empty_project_list_renders_empty_state_without_gallery_controls(): void
    {
        config(['portfolio.projects' => []]);

        $this->get('/')
            ->assertOk()
            ->assertSee('Belum ada proyek')
            ->assertDontSee('id="btn-inspect"', false)
            ->assertDontSee('id="btn-toggle-motion"', false);
    }
}
