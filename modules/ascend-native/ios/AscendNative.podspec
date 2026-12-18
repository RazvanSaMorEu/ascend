Pod::Spec.new do |s|
  s.name           = 'AscendNative'
  s.version        = '1.0.0'
  s.summary        = 'Ascend widget data and workout Live Activity bridge'
  s.author         = ''
  s.homepage       = 'https://github.com/RazvanSaMorEu/ascend'
  s.platforms      = { :ios => '16.2' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
  s.swift_version = '5.9'
end
