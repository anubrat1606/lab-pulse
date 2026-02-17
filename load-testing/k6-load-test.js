/**
 * K6 Load Testing Script for Lab-Pulse
 * 
 * K6 is a modern load testing tool that's great for HTTP/WebSocket testing.
 * Install: brew install k6 (macOS) or see https://k6.io/docs/getting-started/installation/
 * 
 * Run: k6 run k6-load-test.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const loginDuration = new Trend('login_duration');
const pageLoadDuration = new Trend('page_load_duration');
const requestCount = new Counter('requests');

// Test configuration
export const options = {
    stages: [
        { duration: '30s', target: 10 },   // Ramp-up to 10 users
        { duration: '1m', target: 30 },    // Ramp-up to 30 users
        { duration: '2m', target: 30 },    // Stay at 30 users
        { duration: '1m', target: 50 },    // Spike to 50 users
        { duration: '30s', target: 0 },    // Ramp-down to 0 users
    ],
    thresholds: {
        http_req_duration: ['p(95)<2000'], // 95% of requests should be below 2s
        http_req_failed: ['rate<0.05'],    // Error rate should be below 5%
        errors: ['rate<0.1'],              // Custom error rate below 10%
    },
};

const BASE_URL = 'https://nmims-labpulse.web.app';

export default function () {
    // Test 1: Load homepage
    let response = http.get(BASE_URL);
    requestCount.add(1);
    
    check(response, {
        'homepage status is 200': (r) => r.status === 200,
        'homepage loads in <2s': (r) => r.timings.duration < 2000,
    }) || errorRate.add(1);
    
    pageLoadDuration.add(response.timings.duration);
    sleep(1);

    // Test 2: Load static assets
    const assets = [
        `${BASE_URL}/assets/index-CaGjF0Fz.css`,
        `${BASE_URL}/assets/index-BwMmA7ay.js`,
    ];

    const responses = http.batch(assets.map(url => ['GET', url]));
    requestCount.add(responses.length);
    
    responses.forEach(res => {
        check(res, {
            'asset status is 200': (r) => r.status === 200,
        }) || errorRate.add(1);
    });

    sleep(2);

    // Test 3: Simulate student login attempt
    // Note: This will fail without proper authentication, but tests the endpoint
    const loginPayload = JSON.stringify({
        sapId: `TEST${Math.floor(Math.random() * 100000)}`,
        password: 'test123',
    });

    const loginStart = Date.now();
    response = http.post(`${BASE_URL}/api/login`, loginPayload, {
        headers: { 'Content-Type': 'application/json' },
    });
    loginDuration.add(Date.now() - loginStart);
    requestCount.add(1);

    sleep(3);
}

export function handleSummary(data) {
    return {
        'load-test-summary.json': JSON.stringify(data, null, 2),
        stdout: textSummary(data, { indent: ' ', enableColors: true }),
    };
}

function textSummary(data, options) {
    const indent = options.indent || '';
    const enableColors = options.enableColors || false;
    
    let summary = '\n' + '='.repeat(60) + '\n';
    summary += 'K6 LOAD TEST SUMMARY\n';
    summary += '='.repeat(60) + '\n\n';
    
    summary += `Total Requests: ${data.metrics.requests.values.count}\n`;
    summary += `Failed Requests: ${data.metrics.http_req_failed.values.passes}\n`;
    summary += `Request Rate: ${data.metrics.http_reqs.values.rate.toFixed(2)}/s\n\n`;
    
    summary += `Response Times:\n`;
    summary += `  Min: ${data.metrics.http_req_duration.values.min.toFixed(2)}ms\n`;
    summary += `  Avg: ${data.metrics.http_req_duration.values.avg.toFixed(2)}ms\n`;
    summary += `  Max: ${data.metrics.http_req_duration.values.max.toFixed(2)}ms\n`;
    summary += `  p(95): ${data.metrics.http_req_duration.values['p(95)'].toFixed(2)}ms\n`;
    summary += `  p(99): ${data.metrics.http_req_duration.values['p(99)'].toFixed(2)}ms\n\n`;
    
    summary += '='.repeat(60) + '\n';
    
    return summary;
}
